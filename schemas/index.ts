import { z } from "zod";

export const ResultStatus = z.enum(["FINISHED", "DNS", "DNF", "DQ", "UNKNOWN"]);
export type ResultStatus = z.infer<typeof ResultStatus>;

export const Division = z.enum(["femenino", "masculino"]);
export const Category = z.enum(["juvenil", "mayor", "master", "ninos"]);

/** A timing point on the course (parcial). The finish is not listed: it is the result itself. */
export const SplitPoint = z.object({
  id: z.string(),
  label: z.string(),
  distanceMeters: z.number().positive(),
});
export type SplitPoint = z.infer<typeof SplitPoint>;

/** One runner's reading at a split point. Nulls mean "Sin lectura". */
export const SplitResult = z.object({
  id: z.string(),
  elapsedMs: z.number().int().positive().nullable(),
  /** Local wall time "HH:MM:SS" of the reading. */
  clock: z.string().nullable(),
  /** Place at that point among runners of the same race. */
  rank: z.number().int().positive().nullable(),
});
export type SplitResult = z.infer<typeof SplitResult>;

export const SourceReference = z.object({
  sourceId: z.string(),
  file: z.string(),
  sheet: z.string(),
  row: z.number().int().positive(),
});
export type SourceReference = z.infer<typeof SourceReference>;

/** Canonical athlete entry (PRIVATE: holds full names for every entry). */
export const CanonicalEntry = z.object({
  entryId: z.string().regex(/^[a-z0-9.]+-[a-z0-9]{6}$/),
  raceId: z.string(),
  bibNumber: z.string().regex(/^\d+$/),
  fullName: z.string().min(1).nullable(),
  firstName: z.string().nullable(),
  lastName: z.string().nullable(),
  competitionDivision: Division.nullable(),
  categoryId: Category.nullable(),
  categorySourceLabel: z.string().nullable(),
  ageOnRaceDay: z.number().int().nullable(),
  club: z.string().nullable(),
  resultStatus: ResultStatus,
  identityStatus: z.enum(["verified", "unmatched"]),
  gunTimeMs: z.number().int().positive().nullable(),
  chipTimeMs: z.number().int().positive().nullable(),
  officialTimeMs: z.number().int().positive().nullable(),
  penaltyTimeMs: z.number().int().nullable(),
  /** Position exactly as supplied by the timing file ("Puesto"). */
  suppliedPosition: z.number().int().positive().nullable(),
  sourceReference: SourceReference,
  /** Field-level notes produced during import (e.g. a withheld chip time). */
  reviewNotes: z.array(z.string()),
  /** Split readings, when the timing export has them. */
  splits: z.array(SplitResult).optional(),
  updatedAt: z.string(),
});
export type CanonicalEntry = z.infer<typeof CanonicalEntry>;

export const AwardRef = z.object({
  groupId: z.string(),
  label: z.string(),
  position: z.number().int().positive(),
});
export type AwardRef = z.infer<typeof AwardRef>;

export const RankInfo = z.object({
  rank: z.number().int().positive().nullable(),
  population: z.number().int().nonnegative().nullable(),
});

export const DerivedResult = z.object({
  overallRank: z.number().int().positive().nullable(),
  overallRankPopulation: z.number().int().nonnegative().nullable(),
  divisionRank: z.number().int().positive().nullable(),
  divisionRankPopulation: z.number().int().nonnegative().nullable(),
  categoryRank: z.number().int().positive().nullable(),
  categoryRankPopulation: z.number().int().nonnegative().nullable(),
  paceSecondsPerKm: z.number().nullable(),
  averageSpeedKmh: z.number().nullable(),
  confirmedAwards: z.array(AwardRef),
});
export type DerivedResult = z.infer<typeof DerivedResult>;

/** What the public website is allowed to see. */
export const PublicEntry = z.object({
  entryId: z.string(),
  raceId: z.string(),
  bib: z.string(),
  displayName: z.string().nullable(),
  /** Accent/case-insensitive search key built from displayName only. */
  searchName: z.string().nullable(),
  visibility: z.enum(["public", "restricted", "anonymous"]),
  division: Division.nullable(),
  categoryId: Category.nullable(),
  club: z.string().nullable(),
  status: ResultStatus,
  gunTimeMs: z.number().nullable(),
  chipTimeMs: z.number().nullable(),
  officialTimeMs: z.number().nullable(),
  chipTimeNote: z.string().nullable(),
  overallRank: z.number().nullable(),
  overallRankPopulation: z.number().nullable(),
  divisionRank: z.number().nullable(),
  divisionRankPopulation: z.number().nullable(),
  categoryRank: z.number().nullable(),
  categoryRankPopulation: z.number().nullable(),
  paceSecondsPerKm: z.number().nullable(),
  averageSpeedKmh: z.number().nullable(),
  awards: z.array(AwardRef),
  splits: z.array(SplitResult).optional(),
  profileAvailable: z.boolean(),
  certificateAvailable: z.boolean(),
  socialPreviewAllowed: z.boolean(),
  indexable: z.boolean(),
});
export type PublicEntry = z.infer<typeof PublicEntry>;

export const AwardGroup = z.object({
  groupId: z.string(),
  raceId: z.string(),
  kind: z.enum(["division", "category"]),
  label: z.string(),
  division: Division.nullable(),
  categoryId: Category.nullable(),
  status: z.enum(["provisional", "confirmed"]),
  finishers: z.number().int().nonnegative(),
  /** Set when the calculated podium disagrees with the official podium record. */
  withheldReason: z.string().nullable(),
  podium: z.array(z.object({ position: z.number().int().positive(), entryId: z.string() })),
});
export type AwardGroup = z.infer<typeof AwardGroup>;

export const PublicRace = z.object({
  raceId: z.string(),
  resultsAvailable: z.boolean(),
  startTimeLocal: z.string().nullable(),
  finishers: z.number().int().nonnegative(),
  identifiedFinishers: z.number().int().nonnegative(),
  divisionCounts: z.record(z.string(), z.number()),
  categoryCounts: z.record(z.string(), z.number()),
  hasChipTimes: z.boolean(),
  hasGunTimes: z.boolean(),
  medianTimeMs: z.number().nullable(),
  splitPoints: z.array(SplitPoint).optional(),
});
export type PublicRace = z.infer<typeof PublicRace>;

export const PublicDataset = z.object({
  schemaVersion: z.literal(1),
  version: z.string(),
  generatedAt: z.string(),
  sourceChecksums: z.record(z.string(), z.string()),
  races: z.array(PublicRace),
  entries: z.array(PublicEntry),
  awards: z.array(AwardGroup),
  /** Present only in fixtures: the UI shows a "Datos de ejemplo" banner. */
  sample: z.boolean().optional(),
});
export type PublicDataset = z.infer<typeof PublicDataset>;

export const Issue = z.object({
  level: z.enum(["blocking", "warning", "info"]),
  code: z.string(),
  message: z.string(),
  raceId: z.string().nullable(),
  entryId: z.string().nullable(),
  bib: z.string().nullable(),
  source: z.string().nullable(),
});
export type Issue = z.infer<typeof Issue>;

export const Correction = z.object({
  id: z.string(),
  entryId: z.string(),
  field: z.enum(["fullName", "bibNumber", "competitionDivision", "categoryId", "club", "resultStatus", "gunTimeMs", "chipTimeMs"]),
  newValue: z.union([z.string(), z.number(), z.null()]),
  reason: z.string().min(3),
  approvedBy: z.string().min(2),
  date: z.string(),
});
export type Correction = z.infer<typeof Correction>;
