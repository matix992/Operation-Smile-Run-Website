/**
 * Privacy test helper. Restricted (minor) entries are published as first name
 * + initials, so their surnames must never reach a page, an API response or
 * the search index. The real surnames are only known from the PRIVATE
 * canonical records (data/private/, git-ignored): they are read from there at
 * test time and never written into the repository. Where that file is absent
 * (a fresh clone, CI), `restrictedSurnames` is empty and the tests fall back to
 * the structural check `isInitialsOnly`.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

type Canonical = { entryId: string; fullName: string | null };
type PublicEntry = { entryId: string; visibility: string; displayName: string | null };

const root = process.cwd();
const canonicalFile = path.join(root, "data/private/canonical/entries.json");
const publicFile = path.join(root, "data/public/results.json");

/** Surnames (every word after the first) of entries published as restricted, excluding words that also appear in a public name. */
export function restrictedSurnames(): string[] {
  if (!existsSync(canonicalFile)) return [];
  const canonical = JSON.parse(readFileSync(canonicalFile, "utf8")) as Canonical[];
  const pub = new Map((JSON.parse(readFileSync(publicFile, "utf8")) as { entries: PublicEntry[] }).entries.map((e) => [e.entryId, e]));
  // Words that may legitimately be published: any word of a public name, and the first name of a restricted one.
  const publicWords = new Set<string>();
  for (const c of canonical) {
    const vis = pub.get(c.entryId)?.visibility;
    if (!c.fullName) continue;
    const words = c.fullName.split(/\s+/);
    if (vis === "public") for (const w of words) publicWords.add(w.toLowerCase());
    if (vis === "restricted" && words[0]) publicWords.add(words[0].toLowerCase());
  }
  const out = new Set<string>();
  for (const c of canonical) {
    if (pub.get(c.entryId)?.visibility !== "restricted" || !c.fullName) continue;
    for (const w of c.fullName.split(/\s+/).slice(1)) if (w.length >= 4 && !publicWords.has(w.toLowerCase())) out.add(w);
  }
  return [...out];
}

/** Whole-word, case-sensitive match (so "Isabel" is not found inside "Isabella"). */
export function containsWord(text: string, word: string): boolean {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\p{L}\\p{M}])${escaped}(?![\\p{L}\\p{M}])`, "u").test(text.normalize("NFC"));
}

/** "Jhoel G. B." — first name followed only by initials. */
export const isInitialsOnly = (name: string) => /^\S+(?: \p{Lu}\.)*$/u.test(name);
