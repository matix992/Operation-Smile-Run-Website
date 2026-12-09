/**
 * Builds the public dataset from canonical + derived data, applying the
 * privacy policy. This is the ONLY data the website and its endpoints read.
 * Restricted full names never enter this dataset.
 */
import { createHash } from "node:crypto";
import { PRIVACY, RACES, type PrivacyConfig } from "@/config/event";
import { foldText, restrictedDisplayName } from "@/lib/formatting/text";
import type { RankedEntry } from "@/lib/ranking/engine";
import type { AwardGroup, PublicDataset, PublicEntry, PublicRace, SplitPoint } from "@/schemas";
import type { RaceSummary } from "@/lib/ingest/pipeline";

export function visibilityOf(e: RankedEntry, privacy: PrivacyConfig = PRIVACY): PublicEntry["visibility"] {
  if (e.identityStatus !== "verified" || !e.fullName) return "anonymous";
  if (!privacy.minorsPublicationAuthorized && e.categoryId && privacy.restrictedCategories.includes(e.categoryId)) return "restricted";
  return "public";
}

export function toPublicEntry(e: RankedEntry, privacy: PrivacyConfig = PRIVACY): PublicEntry {
  const visibility = visibilityOf(e, privacy);
  const displayName = visibility === "public" ? e.fullName : visibility === "restricted" ? restrictedDisplayName(e.fullName!) : null;
  const finished = e.resultStatus === "FINISHED" && e.derived.overallRank != null;
  return {
    entryId: e.entryId,
    raceId: e.raceId,
    bib: e.bibNumber,
    displayName,
    searchName: displayName ? foldText(displayName) : null,
    visibility,
    division: e.competitionDivision,
    categoryId: e.categoryId,
    club: visibility === "public" ? e.club : null,
    status: e.resultStatus,
    gunTimeMs: e.gunTimeMs,
    chipTimeMs: e.chipTimeMs,
    officialTimeMs: e.officialTimeMs,
    chipTimeNote: e.reviewNotes.includes("Tiempo chip en revisión") ? "Tiempo chip en revisión" : null,
    overallRank: e.derived.overallRank,
    overallRankPopulation: e.derived.overallRankPopulation,
    divisionRank: e.derived.divisionRank,
    divisionRankPopulation: e.derived.divisionRankPopulation,
    categoryRank: e.derived.categoryRank,
    categoryRankPopulation: e.derived.categoryRankPopulation,
    paceSecondsPerKm: e.derived.paceSecondsPerKm,
    averageSpeedKmh: e.derived.averageSpeedKmh,
    awards: e.derived.confirmedAwards,
    ...(e.splits ? { splits: e.splits } : {}),
    profileAvailable: visibility !== "anonymous",
    // Certificate and Instagram Story: public names, or restricted (initials) names when the organizer allows it.
    certificateAvailable: finished && (visibility === "public" || (visibility === "restricted" && privacy.minorsExportsWithInitials === true)),
    socialPreviewAllowed: visibility === "public",
    indexable: visibility === "public" && privacy.indexAthletePages,
  };
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : Math.round((s[mid - 1]! + s[mid]!) / 2);
}

export function buildPublicDataset(args: {
  ranked: RankedEntry[];
  awards: AwardGroup[];
  races: RaceSummary[];
  checksums: Record<string, string>;
  generatedAt: string;
  privacy?: PrivacyConfig;
  /** Race configs to publish (defaults to config/event.ts). */
  raceConfigs?: typeof RACES;
  /** Split points per race id, when the timing export has them. */
  splitPoints?: Record<string, SplitPoint[]>;
}): PublicDataset {
  const entries = args.ranked
    .map((e) => toPublicEntry(e, args.privacy))
    .sort((a, b) => a.raceId.localeCompare(b.raceId) || (a.overallRank ?? 1e9) - (b.overallRank ?? 1e9) || Number(a.bib) - Number(b.bib));

  const races: PublicRace[] = (args.raceConfigs ?? RACES).map((cfg) => {
    const summary = args.races.find((r) => r.raceId === cfg.raceId);
    const own = entries.filter((e) => e.raceId === cfg.raceId);
    const finishers = own.filter((e) => e.overallRank != null);
    const divisionCounts: Record<string, number> = {};
    const categoryCounts: Record<string, number> = {};
    for (const e of finishers) {
      if (e.division) divisionCounts[e.division] = (divisionCounts[e.division] ?? 0) + 1;
      if (e.categoryId && e.division) {
        const k = `${e.categoryId}:${e.division}`;
        categoryCounts[k] = (categoryCounts[k] ?? 0) + 1;
      }
    }
    return {
      raceId: cfg.raceId,
      resultsAvailable: cfg.resultsAvailable && own.length > 0,
      startTimeLocal: summary?.startTimeLocal ?? null,
      finishers: finishers.length,
      identifiedFinishers: finishers.filter((e) => e.visibility !== "anonymous").length,
      divisionCounts,
      categoryCounts,
      hasChipTimes: own.some((e) => e.chipTimeMs != null),
      hasGunTimes: own.some((e) => e.gunTimeMs != null),
      medianTimeMs: median(finishers.map((e) => e.officialTimeMs!).filter((x) => x != null)),
      ...(args.splitPoints?.[cfg.raceId] ? { splitPoints: args.splitPoints[cfg.raceId] } : {}),
    };
  });

  const body = JSON.stringify({ entries, awards: args.awards, races });
  const version = createHash("sha256").update(body).digest("hex").slice(0, 12);
  return {
    schemaVersion: 1,
    version,
    generatedAt: args.generatedAt,
    sourceChecksums: args.checksums,
    races,
    entries,
    awards: args.awards,
  };
}
