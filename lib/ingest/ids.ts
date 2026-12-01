/**
 * Immutable entry identifiers.
 *
 * IDs are random, persisted in data/entry-ids.json and keyed by the SOURCE
 * identity of a record (race + bib as printed in the timing file). Names and
 * array positions are never used. Corrections are applied after ID
 * assignment, so fixing a name, bib or time keeps every shared URL working.
 * If a corrected timing file changes a bib itself, add an alias:
 *   "aliases": { "5k:999": "5k:275" }
 */
import { randomBytes } from "node:crypto";

export interface IdRegistry {
  ids: Record<string, string>;
  aliases?: Record<string, string>;
}

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

function randomSuffix(): string {
  const bytes = randomBytes(6);
  return [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join("");
}

export function sourceKey(raceId: string, bib: string): string {
  return `${raceId}:${bib}`;
}

export function assignEntryId(registry: IdRegistry, raceId: string, bib: string): { entryId: string; created: boolean } {
  let key = sourceKey(raceId, bib);
  key = registry.aliases?.[key] ?? key;
  const existing = registry.ids[key];
  if (existing) return { entryId: existing, created: false };
  const used = new Set(Object.values(registry.ids));
  let id: string;
  do id = `${raceId}-${randomSuffix()}`;
  while (used.has(id));
  registry.ids[key] = id;
  return { entryId: id, created: true };
}
