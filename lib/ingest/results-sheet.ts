/**
 * Parses timing-results worksheets (the CronoSports-style template used for
 * this event, but tolerant of header variations): finds every header row,
 * maps columns through aliases, and returns raw rows with full provenance.
 */
import { normalizeLabel } from "@/lib/formatting/text";
import { excelDurationToMs, excelTimeOfDay, parseDurationString } from "@/lib/formatting/time";
import type { Cell, Sheet } from "./xlsx";

export type Field = "position" | "bib" | "name" | "sex" | "category" | "club" | "chip" | "gun";

export const HEADER_ALIASES: Record<Field, string[]> = {
  position: ["puesto", "pos", "posicion", "lugar", "clasificacion"],
  bib: ["n dorsal", "no dorsal", "nro dorsal", "numero dorsal", "dorsal", "bib"],
  name: ["nombre completo", "nombre", "atleta", "participante"],
  sex: ["sexo", "genero", "rama"],
  category: ["categoria"],
  club: ["club equipo", "club", "equipo"],
  chip: ["tiempo chip", "chip", "tiempo neto"],
  gun: ["tiempo gral", "tiempo general", "tiempo oficial", "tiempo pistola", "tiempo bruto"],
};

const ALIAS_LOOKUP = new Map<string, Field>();
for (const [field, aliases] of Object.entries(HEADER_ALIASES) as [Field, string[]][]) {
  for (const a of aliases) ALIAS_LOOKUP.set(a, field);
}

export interface TimeValue {
  ms: number | null;
  error: string | null;
  formula: string | null;
  cellRef: string | null;
}

export interface RawRow {
  sheet: string;
  row: number;
  position: number | null;
  positionRaw: string | null;
  bibRaw: string | null;
  name: string | null;
  nameError: string | null;
  sex: string | null;
  category: string | null;
  club: string | null;
  chip: TimeValue;
  gun: TimeValue;
}

export interface SheetMeta {
  date: string | null;
  startTimeLocal: string | null;
  distanceLabel: string | null;
  title: string | null;
}

export interface ParsedSheet {
  sheet: string;
  hidden: boolean;
  meta: SheetMeta;
  blocks: { headerRow: number; columns: Partial<Record<Field, number>>; rows: RawRow[] }[];
  unmappedHeaders: string[];
}

function cellText(c: Cell | undefined): string | null {
  if (!c || c.type === "empty" || c.value == null) return null;
  if (c.type === "number" && Number.isInteger(c.value)) return String(c.value);
  return String(c.value).trim() || null;
}

function detectHeader(cells: Map<number, Cell>): { columns: Partial<Record<Field, number>>; unmapped: string[] } | null {
  const columns: Partial<Record<Field, number>> = {};
  const unmapped: string[] = [];
  for (const c of cells.values()) {
    if (c.type !== "string") continue;
    const label = normalizeLabel(String(c.value));
    const field = ALIAS_LOOKUP.get(label);
    if (field && columns[field] === undefined) columns[field] = c.col;
    else if (label) unmapped.push(String(c.value));
  }
  if (columns.bib !== undefined && columns.name !== undefined && (columns.gun !== undefined || columns.chip !== undefined)) {
    return { columns, unmapped };
  }
  return null;
}

function readTime(c: Cell | undefined): TimeValue {
  if (!c || c.type === "empty") return { ms: null, error: null, formula: c?.formula ?? null, cellRef: c?.ref ?? null };
  const base = { formula: c.formula, cellRef: c.ref };
  if (c.type === "number") {
    const r = excelDurationToMs(c.value as number);
    return r.ok ? { ms: r.ms, error: null, ...base } : { ms: null, error: r.reason, ...base };
  }
  if (c.type === "string") {
    const r = parseDurationString(String(c.value));
    return r.ok ? { ms: r.ms, error: null, ...base } : { ms: null, error: r.reason, ...base };
  }
  return { ms: null, error: `valor no válido (${String(c.value)})`, ...base };
}

function parsePosition(c: Cell | undefined): { value: number | null; raw: string | null } {
  const raw = cellText(c);
  if (raw == null) return { value: null, raw: null };
  const m = /^(\d+)\s*[º°o.]?$/i.exec(raw.trim());
  return { value: m ? Number(m[1]) : null, raw };
}

function findMetaValue(sheet: Sheet, label: string): Cell | undefined {
  const target = normalizeLabel(label);
  for (const cells of sheet.rows.values()) {
    const sorted = [...cells.values()].sort((a, b) => a.col - b.col);
    const idx = sorted.findIndex((c) => c.type === "string" && normalizeLabel(String(c.value)) === target);
    if (idx >= 0) return sorted.slice(idx + 1).find((c) => c.type !== "empty");
  }
  return undefined;
}

function parseMeta(sheet: Sheet): SheetMeta {
  const dateCell = findMetaValue(sheet, "Fecha:");
  const startCell = findMetaValue(sheet, "Hora de Partida:");
  const distCell = findMetaValue(sheet, "Distancia:");
  let date: string | null = null;
  const dateText = cellText(dateCell);
  if (dateText) {
    const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(dateText);
    if (m) date = `${m[3]}-${m[2]!.padStart(2, "0")}-${m[1]!.padStart(2, "0")}`; // dd/mm/yyyy (Bolivia)
  }
  let startTimeLocal: string | null = null;
  if (startCell?.type === "number") startTimeLocal = excelTimeOfDay(startCell.value as number);
  const firstRow = sheet.rows.get(Math.min(...sheet.rows.keys()));
  const title = firstRow ? [...firstRow.values()].map(cellText).filter(Boolean).join(" ").replace(/\s+/g, " ") || null : null;
  return { date, startTimeLocal, distanceLabel: cellText(distCell), title };
}

export function parseResultsSheet(sheet: Sheet): ParsedSheet {
  const rowNums = [...sheet.rows.keys()].sort((a, b) => a - b);
  const blocks: ParsedSheet["blocks"] = [];
  const unmappedHeaders = new Set<string>();
  let current: ParsedSheet["blocks"][number] | null = null;

  for (const rn of rowNums) {
    const cells = sheet.rows.get(rn)!;
    const header = detectHeader(cells);
    if (header) {
      header.unmapped.forEach((u) => unmappedHeaders.add(u));
      current = { headerRow: rn, columns: header.columns, rows: [] };
      blocks.push(current);
      continue;
    }
    if (!current) continue;
    const col = current.columns;
    const get = (f: Field) => (col[f] !== undefined ? cells.get(col[f]!) : undefined);
    const nameCell = get("name");
    const pos = parsePosition(get("position"));
    const bibRaw = cellText(get("bib"));
    const chip = readTime(get("chip"));
    const gun = readTime(get("gun"));
    const meaningful = [bibRaw, cellText(nameCell), chip.ms, gun.ms, pos.raw].some((v) => v != null);
    if (!meaningful) continue; // blank row / spacer between blocks
    const errorOf = (c: Cell | undefined) => (c?.type === "error" ? String(c.value) : null);
    current.rows.push({
      sheet: sheet.name,
      row: rn,
      position: pos.value,
      positionRaw: pos.raw,
      bibRaw,
      name: nameCell?.type === "string" ? cellText(nameCell) : null,
      nameError: errorOf(nameCell),
      sex: get("sex")?.type === "string" ? cellText(get("sex")) : null,
      category: get("category")?.type === "string" ? cellText(get("category")) : null,
      club: get("club")?.type === "string" ? cellText(get("club")) : null,
      chip,
      gun,
    });
  }
  return { sheet: sheet.name, hidden: sheet.hidden, meta: parseMeta(sheet), blocks, unmappedHeaders: [...unmappedHeaders] };
}
