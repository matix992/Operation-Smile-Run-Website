/**
 * npm run data:import
 *
 * Reads the raw timing files listed in data/sources.json (never modifying
 * them), validates, ranks, computes awards and writes:
 *   data/private/canonical/entries.json   canonical records (PRIVATE)
 *   data/private/staged/results.json      proposed public dataset
 *   data/private/reports/...              full report with names (PRIVATE)
 *   data/reports/validation-report.md     report without names (safe to commit)
 * Then prints a preview of what would change versus the published dataset.
 * Nothing is published until `npm run data:publish`.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { runPipeline, type SourceSpec } from "@/lib/ingest/pipeline";
import type { IdRegistry } from "@/lib/ingest/ids";
import { buildPublicDataset } from "@/lib/privacy/publish";
import { renderReport } from "@/lib/validation/report";
import { Correction, PublicDataset, type PublicDataset as PublicDatasetT } from "@/schemas";
import { diffDatasets } from "./diff";
import { P, ROOT, readJson, writeJson, writeText } from "./lib";

const sources = readJson<{ sources: SourceSpec[] }>(P.sources, { sources: [] }).sources;
const registry = readJson<IdRegistry>(P.ids, { ids: {} });
const corrections = Correction.array().parse(readJson<unknown[]>(P.corrections, []));

const out = runPipeline({
  sources,
  readFile: (file) => new Uint8Array(readFileSync(path.resolve(ROOT, file))),
  registry,
  corrections,
});

// Deterministic generatedAt: latest source modification / correction date, so
// re-importing identical inputs produces byte-identical output.
const generatedAt =
  [...out.entries.map((e) => e.updatedAt), ...corrections.map((c) => c.date)].filter((d) => /^\d{4}-/.test(d)).sort().pop() ??
  "1970-01-01T00:00:00Z";

const dataset = PublicDataset.parse(
  buildPublicDataset({ ranked: out.ranked, awards: out.awards, races: out.races, checksums: out.checksums, generatedAt }),
);

writeJson(P.ids, registry);
writeJson(P.canonical, out.ranked);
writeJson(P.staged, dataset);
writeText(P.privateReport, renderReport(out, dataset, { includeNames: true, generatedAt }));
writeText(P.publicReport, renderReport(out, dataset, { includeNames: false, generatedAt }));
writeJson(P.issuesJson, out.issues.map((i) => ({ ...i })));

const blocking = out.issues.filter((i) => i.level === "blocking").length;
const warnings = out.issues.filter((i) => i.level === "warning").length;
console.log("\nImportación completada");
for (const r of out.races) {
  console.log(`  ${r.raceId}: ${r.sourceRows} filas · ${r.imported} importadas · ${r.identified} identificadas · ${r.finishers} llegadas clasificadas`);
}
console.log(`  Bloqueantes: ${blocking} · Advertencias: ${warnings} · IDs nuevos: ${out.idsCreated}`);
console.log(`  Informe: ${path.relative(ROOT, P.publicReport)} (privado: ${path.relative(ROOT, P.privateReport)})`);

const current = readJson<PublicDatasetT | null>(P.public, null);
console.log("\nVista previa de cambios frente a la versión publicada:");
console.log(diffDatasets(current, dataset));
console.log(blocking ? "\n✗ Hay errores bloqueantes: `data:publish` se negará a publicar (o use --withhold-blocked)." : "\n✓ Listo para `npm run data:publish`.");
