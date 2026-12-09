/**
 * npm run data:audit-exports [-- path/to/results.json]
 *
 * Audits certificate and Instagram Story exports against a public dataset
 * (default: data/public/results.json, the one the site serves). It resolves
 * every entry through the same model the routes use (lib/exports/model.ts) and
 * writes data/reports/export-audit.md, which has NO names: only bibs, entry
 * IDs and counts, so it is safe to commit. Exits with code 1 when a published
 * finisher cannot be exported for a data reason ("incomplete"), so the
 * organizers can review it before announcing downloads.
 */
import path from "node:path";
import { getRaceConfig, PRIVACY } from "@/config/event";
import { resolveExport, type ExportResolution, type IneligibleReason } from "@/lib/exports/model";
import { PublicDataset, type PublicEntry } from "@/schemas";
import { P, readJson, writeText } from "./lib";

const file = process.argv[2] ? path.resolve(process.argv[2]) : P.public;
const ds = PublicDataset.parse(readJson<unknown>(file, null));

type Row = { e: PublicEntry; r: ExportResolution };
const rows: Row[] = ds.entries.map((e) => ({
  e,
  r: resolveExport(e, {
    datasetVersion: ds.version,
    race: ds.races.find((r) => r.raceId === e.raceId),
    awardGroups: ds.awards.filter((g) => g.raceId === e.raceId),
  }),
}));

const out: string[] = [];
const line = (s = "") => out.push(s);
const table = (head: string[], body: (string | number)[][]) => {
  line(`| ${head.join(" | ")} |`);
  line(`|${head.map(() => "---").join("|")}|`);
  for (const b of body) line(`| ${b.join(" | ")} |`);
  line();
};
const bibs = (xs: PublicEntry[]) => (xs.length ? xs.map((e) => e.bib).sort((a, b) => Number(a) - Number(b) || a.localeCompare(b)).join(", ") : "—");

line("# Auditoría de certificados e historias");
line();
line(`Dataset \`${ds.version}\` (generado ${ds.generatedAt}). Sin nombres: solo dorsales y conteos.`);
line(`Privacidad: menores ${PRIVACY.minorsPublicationAuthorized ? "autorizados" : "no autorizados"}; exportes con iniciales para menores: ${PRIVACY.minorsExportsWithInitials ? "sí" : "no"}.`);
line();

let blocking = 0;
for (const race of ds.races) {
  const cfg = getRaceConfig(race.raceId);
  const rr = rows.filter((x) => x.e.raceId === race.raceId);
  line(`## ${cfg?.name ?? race.raceId}`);
  line();
  if (!race.resultsAvailable || rr.length === 0) {
    line("Sin resultados publicados: no se generan certificados ni historias para esta distancia.");
    if (race.raceId !== "5k") line("Sin recorrido oficial: la historia usa el panel sin mapa (cuadrícula, salida y distancia), nunca el recorrido de 5K.");
    line();
    continue;
  }

  const ok = rr.flatMap((x) => (x.r.eligible ? [x.r.data] : []));
  const status = (s: string) => rr.filter((x) => x.e.status === s).length;
  table(
    ["Entradas", "Finalizaron", "No finalizó", "No largó", "Descalificado", "Sin estado", "Públicas", "Restringidas (menores)", "Anónimas"],
    [[rr.length, status("FINISHED"), status("DNF"), status("DNS"), status("DQ"), status("UNKNOWN"), rr.filter((x) => x.e.visibility === "public").length, rr.filter((x) => x.e.visibility === "restricted").length, rr.filter((x) => x.e.visibility === "anonymous").length]],
  );

  line("### Variantes generables");
  line();
  const podium = (pos: number, kind: "category" | "general") => ok.filter((d) => d.podium?.position === pos && d.podium.kind === kind);
  table(
    ["Variante", "Cantidad", "Dorsales"],
    [
      ["Participación", ok.filter((d) => !d.podium).length, "—"],
      ...([1, 2, 3] as const).flatMap((p) => [
        [`Podio ${p}° (general)`, podium(p, "general").length, podium(p, "general").map((d) => d.bibNumber).join(", ") || "—"],
        [`Podio ${p}° (categoría)`, podium(p, "category").length, podium(p, "category").map((d) => d.bibNumber).join(", ") || "—"],
      ]),
      ["**Total**", ok.length, ""],
    ],
  );
  line(`Estado de los resultados en los exportes: ${[...new Set(ok.map((d) => (d.resultsStatus === "provisional" ? "provisional («Resultado provisional»)" : "confirmado")))].join(", ") || "—"}.`);
  line();

  line("### Sin certificado ni historia");
  line();
  const reasons = new Map<IneligibleReason, PublicEntry[]>();
  for (const x of rr) if (!x.r.eligible) reasons.set(x.r.reason, [...(reasons.get(x.r.reason) ?? []), x.e]);
  const label: Record<IneligibleReason, string> = {
    "results-unavailable": "Distancia sin resultados",
    anonymous: "Anónimo (sin inscripción verificada)",
    restricted: "Menor de edad (privacidad)",
    dns: "No largó",
    dnf: "No finalizó",
    dq: "Descalificado",
    pending: "Pendiente de validación",
    incomplete: "Datos incompletos o inconsistentes (revisar)",
  };
  table(
    ["Motivo", "Cantidad", "Dorsales"],
    [...reasons].map(([k, es]) => [label[k], es.length, k === "restricted" ? "(no se listan)" : bibs(es)]),
  );
  const incomplete = rr.filter((x) => !x.r.eligible && x.r.reason === "incomplete");
  blocking += incomplete.length;
  for (const x of incomplete) if (!x.r.eligible) line(`- Dorsal ${x.e.bib}: ${x.r.detail ?? "sin detalle"}`);
  if (incomplete.length) line();

  line("### Anomalías para revisión de la organización");
  line();
  const fin = rr.filter((x) => x.e.status === "FINISHED").map((x) => x.e);
  const noClock = ok.filter((d) => !d.finishTimeFormatted);
  line(`- Sin hora de llegada (falta hora de largada o tiempo de pistola): ${noClock.length}${noClock.length ? ` (dorsales ${noClock.map((d) => d.bibNumber).join(", ")})` : ""}. El exporte omite «Llegada».`);
  const noChip = fin.filter((e) => e.chipTimeMs == null);
  line(`- Sin tiempo chip: ${noChip.length}${noChip.length ? ` (dorsales ${bibs(noChip)})` : ""}. No se imprime en los exportes.`);
  const byBib = new Map<string, number>();
  for (const e of rr.map((x) => x.e)) byBib.set(e.bib, (byBib.get(e.bib) ?? 0) + 1);
  const dupBibs = [...byBib].filter(([, n]) => n > 1).map(([b]) => b);
  line(`- Dorsales repetidos: ${dupBibs.length ? dupBibs.join(", ") : "ninguno"}.`);
  const byTime = new Map<number, PublicEntry[]>();
  for (const e of fin) if (e.officialTimeMs != null) byTime.set(Math.floor(e.officialTimeMs / 1000), [...(byTime.get(Math.floor(e.officialTimeMs / 1000)) ?? []), e]);
  const ties = [...byTime.values()].filter((g) => g.length > 1);
  line(`- Empates al segundo en tiempo oficial: ${ties.length}${ties.length ? ` (${ties.map((g) => g.map((e) => `${e.bib} (puesto ${e.overallRank})`).join(" = ")).join("; ")})` : ""}. Se respeta el orden oficial publicado.`);
  // Podium source: the published awards (no double award), not the category rank.
  const rankNoAward = fin.filter((e) => e.categoryRank != null && e.categoryRank <= 3 && !e.awards.some((a) => a.groupId.includes(`:${e.categoryId}:`)));
  const awardNotRank = fin.filter((e) => e.awards.some((a) => a.groupId.includes(`:${e.categoryId}:`) && a.position !== e.categoryRank));
  line(`- Puesto 1–3 de categoría sin premio de categoría (el premio fue a la general; sin doble premiación): ${rankNoAward.length}${rankNoAward.length ? ` (dorsales ${bibs(rankNoAward)})` : ""}.`);
  line(`- Premio de categoría distinto del puesto de categoría (corrimiento por la regla anterior): ${awardNotRank.length}${awardNotRank.length ? ` (dorsales ${bibs(awardNotRank)})` : ""}.`);
  const withheld = ds.awards.filter((g) => g.raceId === race.raceId && g.withheldReason);
  line(`- Podios retenidos: ${withheld.length ? withheld.map((g) => `${g.label} (${g.withheldReason})`).join("; ") : "ninguno"}.`);
  const restrictedPodium = rr.filter((x) => x.e.visibility === "restricted" && x.e.awards.length);
  line(`- Ganadores de podio menores de edad sin certificado de podio por privacidad: ${restrictedPodium.length}.`);
  line();
}

const report = out.join("\n");
const target = path.join(path.dirname(P.publicReport), "export-audit.md");
writeText(target, report);
console.log(report);
console.log(`\nInforme: ${path.relative(process.cwd(), target)}`);
if (blocking) {
  console.error(`${blocking} resultado(s) publicados no se pueden exportar por datos incompletos. Revísalos antes de anunciar las descargas.`);
  process.exitCode = 1;
}
