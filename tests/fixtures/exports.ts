/**
 * SYNTHETIC export fixtures (test scenarios and typography fixtures only).
 * Never used by the application, never written to data/public/.
 */
import type { ExportContext } from "@/lib/exports/model";
import type { AwardGroup, PublicEntry, PublicRace } from "@/schemas";

let n = 0;

export function publicEntry(p: Partial<PublicEntry> = {}): PublicEntry {
  n++;
  return {
    entryId: `5k-fx${String(n).padStart(4, "0")}`,
    raceId: "5k",
    bib: "132",
    displayName: "María F. R.",
    searchName: "maria f. r.",
    visibility: "public",
    division: "femenino",
    categoryId: "mayor",
    club: null,
    status: "FINISHED",
    gunTimeMs: 1_661_000,
    chipTimeMs: 1_658_000,
    officialTimeMs: 1_661_000,
    chipTimeNote: null,
    overallRank: 58,
    overallRankPopulation: 146,
    divisionRank: 12,
    divisionRankPopulation: 75,
    categoryRank: 9,
    categoryRankPopulation: 31,
    paceSecondsPerKm: 332.2,
    averageSpeedKmh: 10.8,
    awards: [],
    profileAvailable: true,
    certificateAvailable: true,
    socialPreviewAllowed: true,
    indexable: false,
    ...p,
  };
}

export function race(p: Partial<PublicRace> = {}): PublicRace {
  return {
    raceId: "5k",
    resultsAvailable: true,
    startTimeLocal: "07:07:19",
    finishers: 146,
    identifiedFinishers: 144,
    divisionCounts: {},
    categoryCounts: {},
    hasChipTimes: true,
    hasGunTimes: true,
    medianTimeMs: null,
    ...p,
  };
}

export function awardGroup(p: Partial<AwardGroup> & Pick<AwardGroup, "groupId" | "podium">): AwardGroup {
  const [raceId, group, division] = p.groupId.split(":");
  return {
    raceId: raceId!,
    kind: group === "general" ? "division" : "category",
    label: "Grupo",
    division: (division as AwardGroup["division"]) ?? null,
    categoryId: group === "general" ? null : (group as AwardGroup["categoryId"]),
    status: "provisional",
    finishers: 30,
    withheldReason: null,
    ...p,
  };
}

/** An entry on a podium of `groupId` at `position`, with its award group. */
export function podiumEntry(groupId: string, position: number, label: string, p: Partial<PublicEntry> = {}) {
  const e = publicEntry({ awards: [{ groupId, label, position }], ...p });
  const g = awardGroup({ groupId, label, podium: [{ position, entryId: e.entryId }] });
  return { e, g };
}

export function ctx(p: Partial<ExportContext> = {}): ExportContext {
  return { datasetVersion: "fixture", race: race(), awardGroups: [], ...p };
}
