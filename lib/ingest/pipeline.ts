/**
 * Import pipeline: raw files -> normalized records -> validation ->
 * canonical entries -> rankings -> awards -> cross-checks.
 * Pure apart from the injected file reader, so it is fully testable and
 * idempotent (same inputs + same ID registry => identical output).
 */
import { createHash } from "node:crypto";
import { CATEGORIES, DIVISIONS, getRaceConfig, type RaceConfig } from "@/config/event";
import { cleanName, foldText, normalizeBib, normalizeLabel } from "@/lib/formatting/text";
import { formatDuration, paceSecondsPerKm } from "@/lib/formatting/time";
import { computeAwards } from "@/lib/awards/engine";
import { orderInversions, rankRace, type RankedEntry } from "@/lib/ranking/engine";
import { IssueLog } from "@/lib/validation/issues";
import type { AwardGroup, CanonicalEntry, Correction, Issue } from "@/schemas";
import { CanonicalEntry as CanonicalEntrySchema } from "@/schemas";
import { assignEntryId, type IdRegistry } from "./ids";
import { parseResultsSheet, type ParsedSheet, type RawRow } from "./results-sheet";
import { readWorkbook } from "./xlsx";

export interface SourceSpec {
  sourceId: string;
  raceId: string;
  file: string;
  /** Sheet holding the complete classification (authoritative for times and positions). */
  primarySheet: string;
  /** Sheets used only to cross-check (e.g. the per-category classification). */
  crossCheckSheets: string[];
}

export interface PipelineInput {
  sources: SourceSpec[];
  readFile: (path: string) => Uint8Array;
  registry: IdRegistry;
  corrections: Correction[];
}

export interface RaceSummary {
  raceId: string;
  sourceRows: number;
  imported: number;
  identified: number;
  unidentified: number;
  finishers: number;
  unknownStatus: number;
  startTimeLocal: string | null;
  sourceDate: string | null;
  distanceLabel: string | null;
}

export interface PipelineOutput {
  entries: CanonicalEntry[];
  ranked: RankedEntry[];
  awards: AwardGroup[];
  issues: Issue[];
  races: RaceSummary[];
  checksums: Record<string, string>;
  idsCreated: number;
  correctionsApplied: { correction: Correction; previous: unknown }[];
}

/** Values in the club column that mean "no club". */
const NO_CLUB = new Set(["ninguno", "sin", "sin club", "s c", "no", "no tengo", "individual", "n a", "na", "x"]);

function divisionFrom(raw: string | null) {
  if (!raw) return null;
  const n = normalizeLabel(raw);
  return DIVISIONS.find((d) => d.sourceAliases.includes(n))?.id ?? undefined;
}

function categoryFrom(raw: string | null, race: RaceConfig) {
  if (!raw) return null;
  const n = normalizeLabel(raw);
  return CATEGORIES.filter((c) => race.categories.includes(c.id)).find((c) => c.sourceAliases.includes(n))?.id ?? undefined;
}

function nameKey(name: string | null) {
  return name ? foldText(name) : null;
}

export function runPipeline(input: PipelineInput): PipelineOutput {
  const log = new IssueLog();
  const entries: CanonicalEntry[] = [];
  const checksums: Record<string, string> = {};
  const raceSummaries: RaceSummary[] = [];
  const crossChecks: { race: RaceConfig; sheet: ParsedSheet; sourceId: string }[] = [];
  let idsCreated = 0;

  for (const src of input.sources) {
    const race = getRaceConfig(src.raceId);
    if (!race) {
      log.blocking("UNKNOWN_RACE", `La fuente ${src.sourceId} apunta a una distancia no configurada (${src.raceId}).`, { source: src.sourceId });
      continue;
    }
    const bytes = input.readFile(src.file);
    checksums[src.file] = createHash("sha256").update(bytes).digest("hex");
    const wb = readWorkbook(bytes);
    const updatedAt = wb.modified ?? "desconocido";

    for (const s of wb.sheets.filter((s) => s.hidden)) {
      log.info("HIDDEN_SHEET", `Hoja oculta "${s.name}" inspeccionada y no utilizada.`, { source: src.sourceId });
    }
    const primary = wb.sheets.find((s) => s.name === src.primarySheet);
    if (!primary) {
      log.blocking("MISSING_SHEET", `No se encontró la hoja "${src.primarySheet}".`, { source: src.sourceId, raceId: race.raceId });
      continue;
    }
    const parsed = parseResultsSheet(primary);
    for (const h of parsed.unmappedHeaders) {
      log.info("UNMAPPED_COLUMN", `Columna sin uso en "${primary.name}": ${h}`, { source: src.sourceId });
    }
    if (parsed.meta.date && parsed.meta.date !== "2026-11-29") {
      log.warning("DATE_MISMATCH", `La planilla indica la fecha ${parsed.meta.date}.`, { source: src.sourceId });
    }
    const rows = parsed.blocks.flatMap((b) => b.rows);
    for (const sheetName of src.crossCheckSheets) {
      const s = wb.sheets.find((x) => x.name === sheetName);
      if (s) crossChecks.push({ race, sheet: parseResultsSheet(s), sourceId: src.sourceId });
      else log.warning("MISSING_SHEET", `No se encontró la hoja de control "${sheetName}".`, { source: src.sourceId });
    }

    let imported = 0;
    for (const row of rows) {
      const entry = normalizeRow(row, race, src, updatedAt, input.registry, log);
      if (!entry) continue;
      if (entry.created) idsCreated++;
      entries.push(entry.entry);
      imported++;
    }

    raceSummaries.push({
      raceId: race.raceId,
      sourceRows: rows.length,
      imported,
      identified: 0,
      unidentified: 0,
      finishers: 0,
      unknownStatus: 0,
      startTimeLocal: parsed.meta.startTimeLocal,
      sourceDate: parsed.meta.date,
      distanceLabel: parsed.meta.distanceLabel,
    });
  }

  // Corrections (approved by an organizer; never from public requests directly)
  const correctionsApplied: PipelineOutput["correctionsApplied"] = [];
  for (const c of input.corrections) {
    const e = entries.find((x) => x.entryId === c.entryId);
    if (!e) {
      log.blocking("CORRECTION_TARGET_MISSING", `La corrección ${c.id} apunta a ${c.entryId}, que no existe.`, { entryId: c.entryId });
      continue;
    }
    const previous = e[c.field];
    (e as Record<string, unknown>)[c.field] = c.newValue;
    if (c.field === "fullName" && typeof c.newValue === "string") e.identityStatus = "verified";
    if (c.field === "gunTimeMs" || c.field === "chipTimeMs") {
      const race = getRaceConfig(e.raceId)!;
      e.officialTimeMs = race.officialTimeField === "gun" ? e.gunTimeMs : e.chipTimeMs;
    }
    e.updatedAt = c.date;
    e.reviewNotes.push(`Corrección ${c.id}: ${c.reason}`);
    correctionsApplied.push({ correction: c, previous });
    log.info("CORRECTION_APPLIED", `Corrección ${c.id} aplicada a ${c.field}.`, { entryId: e.entryId, bib: e.bibNumber });
  }

  // Schema validation of every canonical record
  for (const e of entries) {
    const r = CanonicalEntrySchema.safeParse(e);
    if (!r.success) log.blocking("SCHEMA", `Registro inválido: ${r.error.issues.map((i) => i.path.join(".") + " " + i.message).join("; ")}`, { entryId: e.entryId, bib: e.bibNumber, raceId: e.raceId });
  }

  // Race-level validation, ranking and awards
  const ranked: RankedEntry[] = [];
  const awards: AwardGroup[] = [];
  for (const summary of raceSummaries) {
    const race = getRaceConfig(summary.raceId)!;
    const own = entries.filter((e) => e.raceId === race.raceId);
    validateRace(own, race, log);
    const r = rankRace(own, race);
    const a = computeAwards(r, race);
    for (const e of r) e.derived.confirmedAwards = a.byEntry.get(e.entryId) ?? [];
    ranked.push(...r);
    awards.push(...a.groups);
    summary.identified = own.filter((e) => e.identityStatus === "verified").length;
    summary.unidentified = own.length - summary.identified;
    summary.finishers = r.filter((e) => e.derived.overallRank != null).length;
    summary.unknownStatus = own.filter((e) => e.resultStatus === "UNKNOWN").length;
  }

  for (const cc of crossChecks) crossCheck(cc.sheet, cc.race, ranked, awards, log, cc.sourceId);

  return { entries, ranked, awards, issues: log.items, races: raceSummaries, checksums, idsCreated, correctionsApplied };
}

function normalizeRow(
  row: RawRow,
  race: RaceConfig,
  src: SourceSpec,
  updatedAt: string,
  registry: IdRegistry,
  log: IssueLog,
): { entry: CanonicalEntry; created: boolean } | null {
  const where = `${row.sheet} fila ${row.row}`;
  const bib = normalizeBib(row.bibRaw);
  if (!bib) {
    log.blocking("MISSING_BIB", `Registro sin dorsal válido (${where}). No se publica.`, { raceId: race.raceId, source: where });
    return null;
  }
  const { entryId, created } = assignEntryId(registry, race.raceId, bib);
  const ctx = { raceId: race.raceId, entryId, bib, source: where };
  const notes: string[] = [];

  const fullName = row.name ? cleanName(row.name) : null;
  const identityStatus = fullName ? "verified" : "unmatched";
  if (!fullName) {
    log.warning(
      "UNMATCHED_TIMING_RECORD",
      `El dorsal ${bib} tiene tiempo registrado pero no tiene atleta asociado${row.nameError ? ` (la planilla muestra ${row.nameError})` : ""}. Se publica como "Atleta sin identificar" hasta su verificación.`,
      ctx,
    );
  }
  if (row.name && row.name !== cleanName(row.name)) {
    log.info("NAME_WHITESPACE", `Espacios sobrantes en el nombre del dorsal ${bib} normalizados.`, ctx);
  }

  let division = divisionFrom(row.sex);
  if (division === undefined) {
    log.blocking("UNKNOWN_DIVISION", `Valor de sexo/rama no reconocido "${row.sex}" (dorsal ${bib}).`, ctx);
    division = null;
  } else if (division === null && identityStatus === "verified") {
    log.blocking("MISSING_DIVISION", `El dorsal ${bib} no tiene sexo/rama.`, ctx);
  }

  let categoryId = categoryFrom(row.category, race);
  if (categoryId === undefined) {
    log.blocking("UNKNOWN_CATEGORY", `Categoría no reconocida "${row.category}" (dorsal ${bib}).`, ctx);
    categoryId = null;
  } else if (categoryId === null && identityStatus === "verified") {
    log.blocking("MISSING_CATEGORY", `El dorsal ${bib} no tiene categoría.`, ctx);
  }

  const clubRaw = row.club ? cleanName(row.club) : null;
  const club = clubRaw && !NO_CLUB.has(normalizeLabel(clubRaw)) ? clubRaw : null;

  for (const [label, tv] of [["general", row.gun], ["chip", row.chip]] as const) {
    if (tv.error) log.blocking("INVALID_TIME", `Tiempo ${label} inválido en ${tv.cellRef}: ${tv.error} (dorsal ${bib}).`, ctx);
    if (tv.formula && tv.ms != null) {
      log.warning("FORMULA_VALUE", `El tiempo ${label} del dorsal ${bib} proviene de una fórmula (=${tv.formula}) en ${tv.cellRef}, no de un registro de cronometraje.`, ctx);
    }
  }

  const gunTimeMs = row.gun.ms;
  let chipTimeMs = row.chip.ms;
  if (gunTimeMs != null && chipTimeMs != null && chipTimeMs > gunTimeMs) {
    log.warning(
      "CHIP_GT_GUN",
      `Tiempo chip (${formatDuration(chipTimeMs, { decimals: 3 })}) mayor que el tiempo general (${formatDuration(gunTimeMs, { decimals: 3 })}) para el dorsal ${bib}. El tiempo chip se retiene hasta su verificación.`,
      ctx,
    );
    chipTimeMs = null;
    notes.push("Tiempo chip en revisión");
  }
  if (gunTimeMs != null && chipTimeMs != null && gunTimeMs - chipTimeMs > 10 * 60_000) {
    log.warning("LARGE_GUN_CHIP_GAP", `Diferencia de más de 10 min entre tiempo general y chip (dorsal ${bib}).`, ctx);
  }

  const officialTimeMs = race.officialTimeField === "gun" ? gunTimeMs : chipTimeMs;
  const resultStatus = officialTimeMs != null ? "FINISHED" : "UNKNOWN";
  if (officialTimeMs == null) {
    log.warning("MISSING_TIME", `El dorsal ${bib} no tiene tiempo oficial; queda pendiente de verificación (no se asume DNF).`, ctx);
  }
  if (row.position == null) {
    log.warning("MISSING_POSITION", `El dorsal ${bib} no tiene puesto en la planilla.`, ctx);
  }

  const entry: CanonicalEntry = {
    entryId,
    raceId: race.raceId,
    bibNumber: bib,
    fullName,
    firstName: null,
    lastName: null,
    competitionDivision: division ?? null,
    categoryId: categoryId ?? null,
    categorySourceLabel: row.category ? cleanName(row.category) : null,
    ageOnRaceDay: null,
    club,
    resultStatus,
    identityStatus,
    gunTimeMs,
    chipTimeMs,
    officialTimeMs,
    penaltyTimeMs: null,
    suppliedPosition: row.position,
    sourceReference: { sourceId: src.sourceId, file: src.file.split("/").pop() ?? src.file, sheet: row.sheet, row: row.row },
    reviewNotes: notes,
    updatedAt,
  };
  return { entry, created };
}

function validateRace(own: CanonicalEntry[], race: RaceConfig, log: IssueLog) {
  // Duplicate bibs
  const byBib = new Map<string, CanonicalEntry[]>();
  for (const e of own) byBib.set(e.bibNumber, [...(byBib.get(e.bibNumber) ?? []), e]);
  for (const [bib, list] of byBib) {
    if (list.length > 1) {
      log.blocking("DUPLICATE_BIB", `El dorsal ${bib} aparece ${list.length} veces (${list.map((e) => `${e.sourceReference.sheet} fila ${e.sourceReference.row}`).join(", ")}).`, { raceId: race.raceId, bib });
    }
  }
  // Possible duplicate people (same normalized name)
  const byName = new Map<string, CanonicalEntry[]>();
  for (const e of own) {
    const k = nameKey(e.fullName);
    if (k) byName.set(k, [...(byName.get(k) ?? []), e]);
  }
  for (const list of byName.values()) {
    if (list.length > 1) {
      log.warning("POSSIBLE_DUPLICATE", `Mismo nombre en los dorsales ${list.map((e) => e.bibNumber).join(", ")}. No se fusionan automáticamente.`, { raceId: race.raceId });
    }
  }
  // Supplied position sequence
  const positions = own.map((e) => e.suppliedPosition).filter((p): p is number => p != null).sort((a, b) => a - b);
  const seen = new Set<number>();
  for (const p of positions) {
    if (seen.has(p)) log.blocking("DUPLICATE_POSITION", `El puesto ${p} está repetido.`, { raceId: race.raceId });
    seen.add(p);
  }
  for (let i = 1; i <= positions.length; i++) {
    if (!seen.has(i)) log.blocking("POSITION_GAP", `Falta el puesto ${i} en la secuencia.`, { raceId: race.raceId });
  }
  // Suspicious pace
  for (const e of own) {
    const pace = paceSecondsPerKm(e.officialTimeMs, race.distanceMeters);
    if (pace != null && (pace < race.suspiciousPace.minSecondsPerKm || pace > race.suspiciousPace.maxSecondsPerKm)) {
      log.warning("SUSPICIOUS_PACE", `Ritmo inusual para el dorsal ${e.bibNumber}. Se marca para revisión; no se modifica.`, { raceId: race.raceId, entryId: e.entryId, bib: e.bibNumber });
    }
  }
  // Supplied order vs time columns (ranking basis check)
  if (race.rankingBasis === "official-order") {
    for (const field of ["gunTimeMs", "chipTimeMs"] as const) {
      const inv = orderInversions(own, field);
      if (inv.length > 0) {
        const label = field === "gunTimeMs" ? "tiempo general" : "tiempo chip";
        log.warning(
          "RANK_ORDER_VS_TIME",
          `El orden oficial (columna Puesto) no coincide con el orden por ${label} en ${inv.length} pares consecutivos. Se conserva el orden oficial; la base de clasificación debe confirmarse con el cronometrador.`,
          { raceId: race.raceId },
        );
        for (const x of inv) {
          log.info(
            "RANK_ORDER_PAIR",
            `Puesto ${x.ahead.suppliedPosition} (dorsal ${x.ahead.bibNumber}) tiene ${label} ${formatDuration(x.ahead[field])} y el puesto ${x.behind.suppliedPosition} (dorsal ${x.behind.bibNumber}) ${formatDuration(x.behind[field])} (diferencia ${(x.deltaMs / 1000).toFixed(1)} s).`,
            { raceId: race.raceId, bib: x.ahead.bibNumber },
          );
        }
      }
    }
  }
}

function crossCheck(sheet: ParsedSheet, race: RaceConfig, ranked: RankedEntry[], awards: AwardGroup[], log: IssueLog, sourceId: string) {
  const own = ranked.filter((e) => e.raceId === race.raceId);
  const byBib = new Map(own.map((e) => [e.bibNumber, e]));
  const listed = new Set<string>();

  for (const block of sheet.blocks) {
    const members: { row: RawRow; entry: RankedEntry }[] = [];
    for (const row of block.rows) {
      const where = `${sheet.sheet} fila ${row.row}`;
      const bib = normalizeBib(row.bibRaw);
      const entry = bib ? byBib.get(bib) : undefined;
      if (!entry) {
        log.warning("CROSSCHECK_UNKNOWN_BIB", `El dorsal ${row.bibRaw} de "${sheet.sheet}" no existe en la clasificación general.`, { raceId: race.raceId, source: where });
        continue;
      }
      listed.add(entry.entryId);
      members.push({ row, entry });
      const ctx = { raceId: race.raceId, entryId: entry.entryId, bib: entry.bibNumber, source: where };
      const diffs: string[] = [];
      if (row.name && nameKey(cleanName(row.name)) !== nameKey(entry.fullName)) diffs.push("nombre");
      if (divisionFrom(row.sex) !== entry.competitionDivision) diffs.push("sexo");
      if (categoryFrom(row.category, race) !== entry.categoryId) diffs.push("categoría");
      if (row.gun.ms !== entry.gunTimeMs) diffs.push(`tiempo general (${formatDuration(row.gun.ms, { decimals: 3 })} frente a ${formatDuration(entry.gunTimeMs, { decimals: 3 })})`);
      const generalChip = entry.chipTimeMs ?? null;
      if (row.chip.ms !== generalChip) {
        diffs.push(`tiempo chip (${formatDuration(row.chip.ms, { decimals: 3 })} frente a ${generalChip == null ? "retenido" : formatDuration(generalChip, { decimals: 3 })})`);
      }
      if (diffs.length) {
        log.warning("CROSSCHECK_MISMATCH", `"${sheet.sheet}" difiere de la clasificación general para el dorsal ${entry.bibNumber}: ${diffs.join(", ")}. Se publica el valor de la clasificación general.`, ctx);
      }
      if (row.position != null && entry.derived.categoryRank != null && row.position !== entry.derived.categoryRank) {
        log.warning("CATEGORY_RANK_MISMATCH", `Puesto por categoría en "${sheet.sheet}": ${row.position}.º; calculado: ${entry.derived.categoryRank}.º (dorsal ${entry.bibNumber}).`, ctx);
      }
    }
    // Official podium record vs calculated podium
    const first = members[0]?.entry;
    if (!first?.categoryId || !first.competitionDivision) continue;
    const group = awards.find((g) => g.groupId === `${race.raceId}:${first.categoryId}:${first.competitionDivision}`);
    if (!group) continue;
    const officialTop = members
      .filter((m) => m.row.position != null && m.row.position <= race.awards.podiumSize)
      .map((m) => `${m.row.position}:${m.entry.entryId}`)
      .join(",");
    // Compare with the category ranking itself: with the no-double-award rule
    // the podium intentionally differs from the category classification.
    const calculatedTop = own
      .filter((e) => e.categoryId === first.categoryId && e.competitionDivision === first.competitionDivision && e.derived.categoryRank != null && e.derived.categoryRank <= race.awards.podiumSize)
      .sort((a, b) => a.derived.categoryRank! - b.derived.categoryRank! || Number(a.bibNumber) - Number(b.bibNumber))
      .map((e) => `${e.derived.categoryRank}:${e.entryId}`)
      .join(",");
    if (officialTop !== calculatedTop) {
      group.withheldReason = "El podio calculado no coincide con la clasificación por categorías de la planilla oficial.";
      log.warning("AWARD_DISCREPANCY", `Podio ${group.label}: la planilla y el cálculo difieren. Se retiene hasta su confirmación.`, { raceId: race.raceId, source: sheet.sheet });
    } else {
      log.info("AWARD_MATCH", `Podio ${group.label}: coincide con "${sheet.sheet}".`, { raceId: race.raceId, source: sourceId });
    }
  }

  for (const e of own) {
    if (e.identityStatus === "verified" && e.derived.overallRank != null && !listed.has(e.entryId)) {
      log.warning(
        "CROSSCHECK_MISSING",
        `El dorsal ${e.bibNumber} está en la clasificación general pero no figura en "${sheet.sheet}". Su puesto por categoría se calcula desde la clasificación general (${e.derived.categoryRank}.º).`,
        { raceId: race.raceId, entryId: e.entryId, bib: e.bibNumber },
      );
    }
  }
}
