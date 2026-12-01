import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export const ROOT = path.resolve(__dirname, "..");
export const P = {
  sources: path.join(ROOT, "data/sources.json"),
  ids: path.join(ROOT, "data/entry-ids.json"),
  corrections: path.join(ROOT, "data/corrections.json"),
  privateDir: path.join(ROOT, "data/private"),
  staged: path.join(ROOT, "data/private/staged/results.json"),
  canonical: path.join(ROOT, "data/private/canonical/entries.json"),
  privateReport: path.join(ROOT, "data/private/reports/validation-report.md"),
  publicReport: path.join(ROOT, "data/reports/validation-report.md"),
  issuesJson: path.join(ROOT, "data/reports/validation-issues.json"),
  public: path.join(ROOT, "data/public/results.json"),
  versions: path.join(ROOT, "data/versions"),
  changelog: path.join(ROOT, "data/versions/CHANGELOG.md"),
};

export function readJson<T>(file: string, fallback: T): T {
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as T) : fallback;
}

export function writeJson(file: string, data: unknown) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(data, null, 2) + "\n", "utf8");
}

export function writeText(file: string, text: string) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text, "utf8");
}
