import "server-only";
import published from "@/data/public/results.json";
import sample from "@/data/sample/results.json";
import { divisionFromSlug, getRaceConfig, RACES, SITE, type RaceConfig } from "@/config/event";
import { formatDuration } from "@/lib/formatting/time";
import { normalizeBib } from "@/lib/formatting/text";
import { searchRecords, type SearchRecord } from "@/lib/search/search";
import { PublicDataset, type AwardGroup, type PublicEntry, type PublicRace, type SplitResult } from "@/schemas";
import { CATEGORY_FROM_SLUG, CATEGORY_SLUG, divisionSlug, groupShort } from "./labels";

/**
 * The only data source of the site. `data/public/results.json` is produced by
 * the import pipeline from the timing export (see README); swapping it never
 * touches UI code. RESULTS_DATASET=sample loads the fictitious fixture in
 * data/sample/ for UI work (DNF/DSQ rows, splits, 1.5K).
 *
 * Validated once at startup: a malformed dataset fails the build, not a page view.
 */
const DATA: PublicDataset = PublicDataset.parse(process.env.RESULTS_DATASET === "sample" ? sample : published);
const BY_ID = new Map(DATA.entries.map((e) => [e.entryId, e]));

export function getDataset() {
  return DATA;
}

/** True when the fictitious sample dataset is loaded. */
export function isSampleData(): boolean {
  return DATA.sample === true;
}

export function getRaces(): { config: RaceConfig; stats: PublicRace }[] {
  return RACES.map((config) => ({ config, stats: DATA.races.find((r) => r.raceId === config.raceId)! }));
}

export function getRace(raceIdOrSlug: string | undefined | null) {
  const config = raceIdOrSlug ? getRaceConfig(raceIdOrSlug) : undefined;
  if (!config) return undefined;
  return { config, stats: DATA.races.find((r) => r.raceId === config.raceId)! };
}

/** Default distance: the first one with results. */
export function defaultRace() {
  return getRaces().find((r) => r.stats.resultsAvailable) ?? getRaces()[0]!;
}

export function getEntries(raceId: string): PublicEntry[] {
  return DATA.entries.filter((e) => e.raceId === raceId);
}

export function getEntry(entryId: string): PublicEntry | undefined {
  return BY_ID.get(entryId);
}

/** Entries with this bib (across distances); leading zeros and "#" are ignored. */
export function getEntriesByBib(bib: string): PublicEntry[] {
  const b = normalizeBib(bib.replace(/^#/, ""));
  return b ? DATA.entries.filter((e) => e.bib === b && e.profileAvailable) : [];
}

/** The runner's reading at a split point, if any. */
export function splitOf(e: PublicEntry, splitId: string | null | undefined): SplitResult | null {
  if (!splitId) return null;
  return e.splits?.find((s) => s.id === splitId) ?? null;
}

/** Local wall time the runner crossed the finish: recorded start + official (gun) time. "07:28". */
export function finishClock(e: PublicEntry): string | null {
  const start = DATA.races.find((r) => r.raceId === e.raceId)?.startTimeLocal;
  if (!start || e.gunTimeMs == null) return null;
  const [h, m, s] = start.split(":").map(Number) as [number, number, number];
  const total = Math.round((h * 3600 + m * 60 + (s || 0)) + e.gunTimeMs / 1000);
  const hh = Math.floor(total / 3600) % 24;
  const mm = Math.floor((total % 3600) / 60);
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

/** Started ("largaron") and finished ("finalizaron") counts for the RaceCard. */
export function raceCounts(raceId: string): { started: number; finished: number } {
  const own = getEntries(raceId);
  return {
    started: own.filter((e) => e.status !== "DNS").length,
    finished: own.filter((e) => e.overallRank != null).length,
  };
}

export function getProfileEntries(): PublicEntry[] {
  return DATA.entries.filter((e) => e.profileAvailable);
}

export function getAwardGroups(raceId: string): AwardGroup[] {
  return DATA.awards.filter((g) => g.raceId === raceId);
}

export function topFinishers(raceId: string, n = 5): PublicEntry[] {
  return getEntries(raceId)
    .filter((e) => e.overallRank != null)
    .sort((a, b) => a.overallRank! - b.overallRank!)
    .slice(0, n);
}

export function searchIndex(): SearchRecord[] {
  return DATA.entries
    .filter((e) => e.profileAvailable && e.displayName)
    .map((e) => ({
      id: e.entryId,
      n: e.displayName!,
      b: e.bib,
      r: getRaceConfig(e.raceId)?.name ?? e.raceId,
      c: groupShort(e),
      t: e.officialTimeMs != null ? formatDuration(e.officialTimeMs) : null,
      p: e.overallRank,
    }));
}

// ---------------------------------------------------------------- queries

export type SortKey = "puesto" | "nombre" | "dorsal" | "tiempo" | "chip" | "ritmo";
export const SORT_KEYS: SortKey[] = ["puesto", "nombre", "dorsal", "tiempo", "chip", "ritmo"];

export interface ResultsQuery {
  raceId: string;
  division: "femenino" | "masculino" | null;
  categoryId: string | null;
  /** Split point id (?parcial=): places and times at that point. */
  split: string | null;
  status: string | null;
  q: string;
  sort: SortKey;
  dir: "asc" | "desc";
  page: number;
  perPage: number;
}

type Params = Record<string, string | string[] | undefined>;

function one(p: Params, k: string): string | undefined {
  const v = p[k];
  return Array.isArray(v) ? v[0] : v;
}

export function parseResultsQuery(params: Params): ResultsQuery {
  const race = getRace(one(params, "distancia")) ?? defaultRace();
  const g = one(params, "genero");
  const cat = CATEGORY_FROM_SLUG[one(params, "categoria") ?? ""] ?? null;
  const sort = (SORT_KEYS as string[]).includes(one(params, "orden") ?? "") ? (one(params, "orden") as SortKey) : "puesto";
  const perPageRaw = Number(one(params, "por"));
  const perPage = SITE.pageSizes.includes(perPageRaw) ? perPageRaw : SITE.defaultPageSize;
  const page = Math.max(1, Math.floor(Number(one(params, "page")) || 1));
  const status = one(params, "estado");
  const parcial = one(params, "parcial");
  return {
    raceId: race.config.raceId,
    division: divisionFromSlug(g),
    categoryId: cat && race.config.categories.includes(cat as never) ? cat : null,
    split: parcial && race.stats.splitPoints?.some((p) => p.id === parcial) ? parcial : null,
    status: status && ["FINISHED", "UNKNOWN", "DNF", "DNS", "DQ"].includes(status) ? status : null,
    q: (one(params, "q") ?? "").slice(0, 80),
    sort,
    dir: one(params, "dir") === "desc" ? "desc" : "asc",
    page,
    perPage,
  };
}

/** Builds a canonical /resultados URL, omitting defaults. */
export function resultsHref(q: Partial<ResultsQuery> & { raceId: string }, base = "/resultados"): string {
  const race = getRaceConfig(q.raceId);
  const sp = new URLSearchParams();
  sp.set("distancia", race?.slug ?? q.raceId);
  if (q.division) sp.set("genero", divisionSlug(q.division) ?? q.division);
  if (q.categoryId) sp.set("categoria", CATEGORY_SLUG[q.categoryId] ?? q.categoryId);
  if (q.split) sp.set("parcial", q.split);
  if (q.status) sp.set("estado", q.status);
  if (q.q) sp.set("q", q.q);
  if (q.sort && q.sort !== "puesto") sp.set("orden", q.sort);
  if (q.dir === "desc") sp.set("dir", "desc");
  if (q.perPage && q.perPage !== SITE.defaultPageSize) sp.set("por", String(q.perPage));
  if (q.page && q.page > 1) sp.set("page", String(q.page));
  return `${base}?${sp.toString()}`;
}

function compare(a: PublicEntry, b: PublicEntry, sort: SortKey): number {
  const nullsLast = (x: number | null, y: number | null) => (x == null ? (y == null ? 0 : 1) : y == null ? -1 : x - y);
  switch (sort) {
    case "nombre":
      return (a.displayName ?? "￿").localeCompare(b.displayName ?? "￿", "es");
    case "dorsal":
      return Number(a.bib) - Number(b.bib);
    case "tiempo":
      return nullsLast(a.officialTimeMs, b.officialTimeMs);
    case "chip":
      return nullsLast(a.chipTimeMs, b.chipTimeMs);
    case "ritmo":
      return nullsLast(a.paceSecondsPerKm, b.paceSecondsPerKm);
    default:
      return nullsLast(a.overallRank, b.overallRank);
  }
}

export function filterEntries(q: Omit<ResultsQuery, "page" | "perPage" | "sort" | "dir">): PublicEntry[] {
  let list = getEntries(q.raceId);
  if (q.division) list = list.filter((e) => e.division === q.division);
  if (q.categoryId) list = list.filter((e) => e.categoryId === q.categoryId);
  if (q.status) list = list.filter((e) => e.status === q.status);
  if (q.q.trim()) {
    const ids = new Set(
      searchRecords(
        list.map((e) => ({ id: e.entryId, n: e.displayName ?? "", b: e.bib, r: e.raceId, c: "", t: null, p: e.overallRank })),
        q.q,
        10_000,
      ).map((r) => r.id),
    );
    list = list.filter((e) => ids.has(e.entryId));
  }
  return list;
}

export function queryResults(q: ResultsQuery) {
  const filtered = filterEntries(q);
  const splitRank = (e: PublicEntry) => splitOf(e, q.split)?.rank ?? null;
  const sorted = [...filtered].sort((a, b) => {
    // With a split selected, the default order is the place at that split.
    const c =
      q.split && q.sort === "puesto"
        ? (splitRank(a) ?? 1e9) - (splitRank(b) ?? 1e9)
        : compare(a, b, q.sort);
    const tie = compare(a, b, "puesto") || Number(a.bib) - Number(b.bib);
    return (q.dir === "desc" ? -c : c) || tie;
  });
  const total = sorted.length;
  const pages = Math.max(1, Math.ceil(total / q.perPage));
  const page = Math.min(q.page, pages);
  const rows = sorted.slice((page - 1) * q.perPage, page * q.perPage);
  return { rows, total, page, pages, from: total ? (page - 1) * q.perPage + 1 : 0, to: (page - 1) * q.perPage + rows.length };
}

/** Counts per filter option given the other active filters (for "Femenino (73)"). */
export function facetCounts(q: ResultsQuery) {
  const base = { raceId: q.raceId, q: q.q, status: q.status, split: null };
  const division: Record<string, number> = {};
  for (const d of ["femenino", "masculino"] as const) {
    division[d] = filterEntries({ ...base, division: d, categoryId: q.categoryId }).length;
  }
  division.all = filterEntries({ ...base, division: null, categoryId: q.categoryId }).length;
  const category: Record<string, number> = {};
  for (const c of getRaceConfig(q.raceId)?.categories ?? []) {
    category[c] = filterEntries({ ...base, division: q.division, categoryId: c }).length;
  }
  category.all = filterEntries({ ...base, division: q.division, categoryId: null }).length;
  const statuses = new Map<string, number>();
  for (const e of filterEntries({ ...base, division: q.division, categoryId: q.categoryId, status: null })) {
    statuses.set(e.status, (statuses.get(e.status) ?? 0) + 1);
  }
  return { division, category, statuses };
}

/** Page (with default sorting) on which an entry appears inside a filtered view. */
export function pageOf(entry: PublicEntry, filter: Partial<ResultsQuery>, perPage = SITE.defaultPageSize): number {
  const list = filterEntries({ raceId: entry.raceId, division: filter.division ?? null, categoryId: filter.categoryId ?? null, split: null, status: null, q: "" })
    .filter((e) => e.overallRank != null)
    .sort((a, b) => a.overallRank! - b.overallRank!);
  const idx = list.findIndex((e) => e.entryId === entry.entryId);
  return idx < 0 ? 1 : Math.floor(idx / perPage) + 1;
}

/** Finish-time histogram (1-minute bins) for the profile insight chart. */
export function timeHistogram(raceId: string, binMs = 60_000) {
  const times = getEntries(raceId)
    .filter((e) => e.overallRank != null && e.officialTimeMs != null)
    .map((e) => e.officialTimeMs!);
  if (times.length === 0) return null;
  const min = Math.floor(Math.min(...times) / binMs) * binMs;
  const max = Math.floor(Math.max(...times) / binMs) * binMs;
  const bins: { start: number; count: number }[] = [];
  for (let s = min; s <= max; s += binMs) bins.push({ start: s, count: 0 });
  for (const t of times) bins[Math.floor((t - min) / binMs)]!.count++;
  return { bins, binMs, total: times.length };
}
