import "server-only";
/**
 * Maps published entries to the shapes the ops components take. All copy
 * follows the design-system glossary. No ranking happens here except the
 * per-group places at a split, derived from the split readings.
 */
import type { ResultRowData, Status } from "@/components/ops/ops";
import { formatDuration, formatPace } from "@/lib/formatting/time";
import type { PublicEntry } from "@/schemas";
import { categoryLabel, divisionLabel, entryName } from "./labels";
import { getEntries, getRace, splitOf } from "./results";

export function rowStatus(e: PublicEntry): Status {
  switch (e.status) {
    case "DNF":
      return "DNF";
    case "DQ":
      return "DSQ";
    case "DNS":
      return "DNS";
    case "UNKNOWN":
      return "PENDING";
    default:
      return e.overallRank != null ? "OK" : "PENDING";
  }
}

export function runnerMeta(e: Pick<PublicEntry, "categoryId" | "division">): string {
  const parts = [e.categoryId ? categoryLabel(e.categoryId) : null, e.division ? divisionLabel(e.division) : null].filter(Boolean);
  return parts.length ? parts.join(" · ") : "Sin categoría";
}

export function runnerHref(e: PublicEntry): string | null {
  return e.profileAvailable ? `/resultados/${e.entryId}` : null;
}

/** Places at a split, overall and inside each gender and category group. */
export function splitPlaces(raceId: string, splitId: string) {
  const read = getEntries(raceId)
    .map((e) => ({ e, s: splitOf(e, splitId) }))
    .filter((x) => x.s?.elapsedMs != null)
    .sort((a, b) => a.s!.elapsedMs! - b.s!.elapsedMs!);
  const gender = new Map<string, number>();
  const category = new Map<string, number>();
  const counters = new Map<string, number>();
  const next = (k: string) => {
    const n = (counters.get(k) ?? 0) + 1;
    counters.set(k, n);
    return n;
  };
  for (const { e } of read) {
    if (e.division) gender.set(e.entryId, next(`g:${e.division}`));
    if (e.categoryId && e.division) category.set(e.entryId, next(`c:${e.categoryId}:${e.division}`));
  }
  return { gender, category };
}

export function toRow(e: PublicEntry, split?: { id: string; places: ReturnType<typeof splitPlaces> } | null): ResultRowData {
  const base = {
    key: e.entryId,
    bib: e.bib,
    name: entryName(e),
    meta: runnerMeta(e),
    category: e.categoryId ? categoryLabel(e.categoryId) : "—",
    href: runnerHref(e),
  };
  if (split) {
    const s = splitOf(e, split.id);
    const point = getRace(e.raceId)?.stats.splitPoints?.find((p) => p.id === split.id);
    const status = rowStatus(e);
    const missing = s?.elapsedMs == null;
    return {
      ...base,
      // A runner who stopped later still has a reading here; one without a reading shows their status.
      status: missing ? (status === "OK" ? "NOREAD" : status) : "OK",
      place: s?.rank ?? null,
      genderPlace: split.places.gender.get(e.entryId) ?? null,
      categoryPlace: split.places.category.get(e.entryId) ?? null,
      time: missing ? undefined : formatDuration(s!.elapsedMs),
      pace: missing || !point ? undefined : formatPace(s!.elapsedMs! / 1000 / (point.distanceMeters / 1000)),
    };
  }
  return {
    ...base,
    status: rowStatus(e),
    place: e.overallRank,
    genderPlace: e.divisionRank,
    categoryPlace: e.categoryRank,
    time: e.officialTimeMs != null ? formatDuration(e.officialTimeMs) : undefined,
    pace: e.paceSecondsPerKm != null ? formatPace(e.paceSecondsPerKm) : undefined,
  };
}
