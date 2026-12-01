/**
 * npm run data:rollback -- <archivo-de-data/versions>
 * Without arguments, lists available versions.
 */
import { copyFileSync, readdirSync, appendFileSync, existsSync } from "node:fs";
import path from "node:path";
import { PublicDataset } from "@/schemas";
import { P, ROOT, readJson } from "./lib";

const target = process.argv[2];
const versions = existsSync(P.versions) ? readdirSync(P.versions).filter((f) => f.endsWith(".json")).sort() : [];
if (!target) {
  console.log(versions.length ? "Versiones disponibles:\n" + versions.map((v) => "  " + v).join("\n") : "No hay versiones guardadas.");
  process.exit(0);
}
const file = path.join(P.versions, path.basename(target));
if (!existsSync(file)) {
  console.error(`No existe ${path.relative(ROOT, file)}`);
  process.exit(1);
}
const restored = PublicDataset.parse(readJson(file, null));
const current = existsSync(P.public) ? PublicDataset.parse(readJson(P.public, null)) : null;
if (current) copyFileSync(P.public, path.join(P.versions, `${new Date().toISOString().replace(/[:.]/g, "-")}_${current.version}.json`));
copyFileSync(file, P.public);
appendFileSync(P.changelog, `## ${new Date().toISOString()} — reversión a ${restored.version}\n\nDesde ${current?.version ?? "ninguna"}.\n\n`);
console.log(`✓ Restaurada la versión ${restored.version}. Vuelva a construir y desplegar el sitio.`);
