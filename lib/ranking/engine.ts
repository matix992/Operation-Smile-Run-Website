/**
 * Centralized, deterministic ranking engine. Every page, export, award and
 * certificate consumes this output; nothing re-ranks on its own.
 *
 * Rules:
 *  - Races are ranked independently (never 1.5K with 5K).
 *  - Only eligible finishers (status FINISHED with an official time) rank.
 *  - "official-order": the supplied Puesto is preserved as overall rank;
 *    division/category ranks follow that same order.
 *  - "gun"/"chip": ranked by integer milliseconds; identical times share a
 *    rank (1, 2, 2, 4). Rounded display values are never used.
 */
import type { RaceConfig } from "@/config/event";
import { averageSpeedKmh, paceSecondsPerKm } from "@/lib/formatting/time";
import type { CanonicalEntry, DerivedResult } from "@/schemas";

export type RankedEntry = CanonicalEntry & { derived: DerivedResult };

export function isEligibleFinisher(e: CanonicalEntry, race: Pick<RaceConfig, "rankingBasis">): boolean {
  if (e.resultStatus !== "FINISHED" || e.officialTimeMs == null) return false;
  if (race.rankingBasis === "official-order") return e.suppliedPosition != null;
  return true;
}

function sortKey(e: CanonicalEntry, basis: RaceConfig["rankingBasis"]): number {
  switch (basis) {
    case "official-order":
      return e.suppliedPosition ?? Number.POSITIVE_INFINITY;
    case "gun":
      return e.gunTimeMs ?? e.officialTimeMs ?? Number.POSITIVE_INFINITY;
    case "chip":
      return e.chipTimeMs ?? Number.POSITIVE_INFINITY;
  }
}

/** Orders eligible entries deterministically (ties broken by bib only for ordering, not rank). */
export function orderEntries(entries: CanonicalEntry[], basis: RaceConfig["rankingBasis"]): CanonicalEntry[] {
  return [...entries].sort((a, b) => sortKey(a, basis) - sortKey(b, basis) || Number(a.bibNumber) - Number(b.bibNumber));
}

/** Standard competition ranking: equal keys share a rank, next rank skips. */
function assignRanks(ordered: CanonicalEntry[], basis: RaceConfig["rankingBasis"]): Map<string, number> {
  const ranks = new Map<string, number>();
  let prevKey: number | null = null;
  let prevRank = 0;
  ordered.forEach((e, i) => {
    const key = sortKey(e, basis);
    const rank = basis !== "official-order" && prevKey !== null && key === prevKey ? prevRank : i + 1;
    ranks.set(e.entryId, rank);
    prevKey = key;
    prevRank = rank;
  });
  return ranks;
}

export function categoryGroupKey(e: Pick<CanonicalEntry, "categoryId" | "competitionDivision">): string | null {
  if (!e.categoryId || !e.competitionDivision) return null;
  return `${e.categoryId}:${e.competitionDivision}`;
}

export function rankRace(entries: CanonicalEntry[], race: RaceConfig): RankedEntry[] {
  const own = entries.filter((e) => e.raceId === race.raceId);
  const eligible = orderEntries(own.filter((e) => isEligibleFinisher(e, race)), race.rankingBasis);

  const overall =
    race.rankingBasis === "official-order"
      ? new Map(eligible.map((e) => [e.entryId, e.suppliedPosition!]))
      : assignRanks(eligible, race.rankingBasis);

  const groupRanks = (keyFn: (e: CanonicalEntry) => string | null) => {
    const groups = new Map<string, CanonicalEntry[]>();
    for (const e of eligible) {
      const k = keyFn(e);
      if (!k) continue;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k)!.push(e);
    }
    const rank = new Map<string, number>();
    const pop = new Map<string, number>();
    for (const list of groups.values()) {
      const r = assignRanks(list, race.rankingBasis);
      for (const e of list) {
        rank.set(e.entryId, r.get(e.entryId)!);
        pop.set(e.entryId, list.length);
      }
    }
    return { rank, pop };
  };

  const division = groupRanks((e) => e.competitionDivision);
  const category = groupRanks(categoryGroupKey);

  return own.map((e) => {
    const eligibleEntry = overall.has(e.entryId);
    return {
      ...e,
      derived: {
        overallRank: overall.get(e.entryId) ?? null,
        overallRankPopulation: eligibleEntry ? eligible.length : null,
        divisionRank: division.rank.get(e.entryId) ?? null,
        divisionRankPopulation: division.pop.get(e.entryId) ?? null,
        categoryRank: category.rank.get(e.entryId) ?? null,
        categoryRankPopulation: category.pop.get(e.entryId) ?? null,
        paceSecondsPerKm: paceSecondsPerKm(e.officialTimeMs, race.distanceMeters),
        averageSpeedKmh: averageSpeedKmh(e.officialTimeMs, race.distanceMeters),
        confirmedAwards: [],
      },
    };
  });
}

/** Adjacent pairs where the supplied order disagrees with a time column. */
export function orderInversions(entries: CanonicalEntry[], field: "gunTimeMs" | "chipTimeMs") {
  const ordered = orderEntries(entries.filter((e) => e.suppliedPosition != null), "official-order");
  const out: { ahead: CanonicalEntry; behind: CanonicalEntry; deltaMs: number }[] = [];
  for (let i = 0; i < ordered.length - 1; i++) {
    const a = ordered[i]!;
    const b = ordered[i + 1]!;
    const ta = a[field];
    const tb = b[field];
    if (ta != null && tb != null && ta > tb) out.push({ ahead: a, behind: b, deltaMs: ta - tb });
  }
  return out;
}
