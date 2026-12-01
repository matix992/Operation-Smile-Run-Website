/**
 * Athlete search. Pure and isomorphic: the same code runs on the server
 * (results filter) and in the browser (autocomplete).
 *  - Case, accent and whitespace insensitive ("jose" finds "José").
 *  - Every query word must match a word of the name (exact > prefix > inside).
 *  - Numeric queries match bibs; leading zeros are ignored; exact bib first.
 */
import { foldText, normalizeBib } from "@/lib/formatting/text";

export interface SearchRecord {
  /** entryId */
  id: string;
  /** Display name (already privacy-filtered). */
  n: string;
  /** Bib */
  b: string;
  /** Race id */
  r: string;
  /** Category + division label, e.g. "Mayores · F" */
  c: string;
  /** Formatted official time or null */
  t: string | null;
  /** Overall rank */
  p: number | null;
}

export function searchKey(name: string): string {
  return foldText(name).replace(/[^a-z0-9ñ ]+/g, " ").replace(/\s+/g, " ").trim();
}

export interface ParsedQuery {
  tokens: string[];
  bib: string | null;
}

export function parseQuery(q: string): ParsedQuery {
  const clean = searchKey(q.replace(/^#/, ""));
  if (!clean) return { tokens: [], bib: null };
  const bib = /^\d+$/.test(clean) ? normalizeBib(clean) : null;
  return { tokens: bib ? [] : clean.split(" "), bib };
}

/** Returns a score > 0 when the record matches, 0 otherwise. */
export function scoreRecord(name: string, bib: string, query: ParsedQuery): number {
  if (query.bib) {
    if (bib === query.bib) return 1000;
    if (bib.startsWith(query.bib)) return 400 - (bib.length - query.bib.length);
    return 0;
  }
  if (query.tokens.length === 0) return 0;
  const words = searchKey(name).split(" ");
  let score = 0;
  for (const t of query.tokens) {
    let best = 0;
    for (const w of words) {
      if (w === t) best = Math.max(best, 30);
      else if (w.startsWith(t)) best = Math.max(best, 20);
      else if (t.length >= 3 && w.includes(t)) best = Math.max(best, 8);
    }
    if (best === 0) return 0;
    score += best;
  }
  if (searchKey(name).startsWith(query.tokens.join(" "))) score += 15;
  return score;
}

export function searchRecords(records: SearchRecord[], q: string, limit = 8): SearchRecord[] {
  const query = parseQuery(q);
  if (!query.bib && query.tokens.length === 0) return [];
  return records
    .map((r) => ({ r, s: scoreRecord(r.n, r.b, query) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || (a.r.p ?? 1e9) - (b.r.p ?? 1e9) || a.r.n.localeCompare(b.r.n, "es"))
    .slice(0, limit)
    .map((x) => x.r);
}
