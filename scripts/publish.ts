/**
 * npm run data:publish [-- --withhold-blocked] [-- --note "motivo"]
 *
 * Promotes data/private/staged/results.json to data/public/results.json.
 *  - Refuses when blocking issues exist (unless --withhold-blocked, which
 *    drops the affected entries from the public dataset).
 *  - Snapshots the previous public version into data/versions/ (rollback).
 *  - Appends to data/versions/CHANGELOG.md.
 * Rebuild/redeploy the site afterwards so every page, certificate and export
 * reflects the new version.
 */
import { copyFileSync, existsSync, appendFileSync } from "node:fs";
import path from "node:path";
import { PublicDataset, type Issue } from "@/schemas";
import { diffDatasets } from "./diff";
import { P, ROOT, readJson, writeJson, writeText } from "./lib";

const args = process.argv.slice(2);
const withhold = args.includes("--withhold-blocked");
const noteIdx = args.indexOf("--note");
const note = noteIdx >= 0 ? args[noteIdx + 1] ?? "" : "";

if (!existsSync(P.staged)) {
  console.error("No hay datos preparados. Ejecute primero `npm run data:import`.");
  process.exit(1);
}
const staged = PublicDataset.parse(readJson(P.staged, null));
const issues = readJson<Issue[]>(P.issuesJson, []);
const blocking = issues.filter((i) => i.level === "blocking");

if (blocking.length && !withhold) {
  console.error(`✗ ${blocking.length} errores bloqueantes. Corríjalos (data/corrections.json) o use --withhold-blocked.`);
  for (const b of blocking) console.error(`  - ${b.code}: ${b.message}`);
  process.exit(1);
}
if (blocking.length && withhold) {
  const blocked = new Set(blocking.map((b) => b.entryId).filter(Boolean));
  const raceWide = blocking.filter((b) => !b.entryId).map((b) => b.raceId);
  staged.entries = staged.entries.filter((e) => !blocked.has(e.entryId) && !raceWide.includes(e.raceId));
  staged.awards = staged.awards.filter((g) => !raceWide.includes(g.raceId) && !g.podium.some((p) => blocked.has(p.entryId)));
  console.warn(`! Se retienen ${blocked.size} registros y ${raceWide.length} distancias con errores bloqueantes.`);
}

const current = existsSync(P.public) ? PublicDataset.parse(readJson(P.public, null)) : null;
if (current?.version === staged.version) {
  console.log("La versión preparada ya está publicada. Nada que hacer.");
  process.exit(0);
}
const diff = diffDatasets(current, staged);
if (current) {
  const snapshot = path.join(P.versions, `${new Date().toISOString().replace(/[:.]/g, "-")}_${current.version}.json`);
  copyFileSync(P.public, snapshot);
  console.log(`Versión anterior guardada en ${path.relative(ROOT, snapshot)}`);
}
writeJson(P.public, staged);
if (!existsSync(P.changelog)) writeText(P.changelog, "# Historial de publicaciones\n\n");
appendFileSync(
  P.changelog,
  `## ${new Date().toISOString()} — versión ${staged.version}\n\n${note ? `Motivo: ${note}\n\n` : ""}Anterior: ${current?.version ?? "ninguna"}\n\n\`\`\`\n${diff}\n\`\`\`\n\n`,
);
console.log(`✓ Publicada la versión ${staged.version}. Vuelva a construir y desplegar el sitio.`);
