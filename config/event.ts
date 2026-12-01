/**
 * Event, race, category, award and privacy configuration.
 *
 * Everything here is either (a) taken from the supplied event materials or
 * (b) an explicit, documented decision. Values that have NOT been confirmed by
 * the organizer are marked as such and drive "provisional" notices in the UI.
 */

export type DivisionId = "femenino" | "masculino";
export type CategoryId = "juvenil" | "mayor" | "master";
export type RankingBasis = "official-order" | "gun" | "chip";
export type TimeField = "gun" | "chip";

export const EVENT = {
  eventId: "operacion-sonrisa-ccs-2026",
  name: "Carrera Benéfica Operación Sonrisa CCS 2026",
  shortName: "Carrera Operación Sonrisa CCS",
  edition: "2026",
  /** ISO date (local, America/La_Paz). Confirmed by the results spreadsheet header ("Fecha: 29/11/2026"). */
  date: "2026-11-29",
  timezone: "America/La_Paz",
  city: "Cochabamba",
  country: "Bolivia",
  /** Supplied by the organizer brief. */
  venue: "PEP Running Box",
  venueArea: "zona del Parque Lincoln",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=PEP%20Running%20Box%20Cochabamba",
  organizer: "Club Estudiantil Operación Sonrisa CCS",
  organizerSchool: "Cochabamba Cooperative School",
  beneficiary: "Fundación Operación Sonrisa Bolivia",
  /**
   * "provisional" until the organizer confirms the published classification.
   * Switch to "official" only after written confirmation.
   */
  publicationStatus: "provisional" as "provisional" | "official",
  /** The official results file carries the CronoSports logo and template. */
  timingProvider: { name: "CronoSports", evidence: "Planilla de resultados con logotipo y plantilla de CronoSports" },
  /**
   * Verified contact channels. Leave null until the organizer confirms them:
   * the site never shows invented contact details.
   */
  contact: {
    email: null as string | null,
    instagram: null as string | null,
    whatsapp: null as string | null,
  },
} as const;

export interface CategoryConfig {
  id: CategoryId;
  label: string;
  /** Age range exactly as written in the official results file. */
  ageLabel: string;
  /** Normalized labels (see normalizeLabel) that map to this category. */
  sourceAliases: string[];
}

export const CATEGORIES: CategoryConfig[] = [
  { id: "juvenil", label: "Juvenil", ageLabel: "15 a 19 años", sourceAliases: ["juvenil 15 a 19 5 km"] },
  { id: "mayor", label: "Mayores", ageLabel: "20 a 35 años", sourceAliases: ["mayor 20 a 35 5 km"] },
  { id: "master", label: "Master", ageLabel: "35 años o más", sourceAliases: ["master 35 anos 5 km"] },
];

export const DIVISIONS: { id: DivisionId; label: string; short: string; sourceAliases: string[] }[] = [
  { id: "femenino", label: "Femenino", short: "F", sourceAliases: ["femenino", "f", "mujer", "damas"] },
  { id: "masculino", label: "Masculino", short: "M", sourceAliases: ["masculino", "m", "hombre", "varones"] },
];

export interface AwardConfig {
  /** "provisional" shows a notice; "confirmed" only after the organizer confirms the awards list. */
  status: "provisional" | "confirmed";
  /** Places per podium. The source classification lists every place; 3 matches common practice and is NOT confirmed. */
  podiumSize: number;
  /** Award groups computed for the race. */
  groups: ("division" | "category")[];
  /**
   * Whether an athlete can appear in both the overall-by-division podium and a
   * category podium. No rule was supplied, so nobody is excluded (documented).
   */
  allowMultipleAwards: boolean;
}

export interface RaceConfig {
  raceId: string;
  /** Value used in URLs (?distancia=). */
  slug: string;
  name: string;
  distanceMeters: number;
  resultsAvailable: boolean;
  /**
   * official-order: the supplied "Puesto" column is authoritative.
   * The supplied order is not strictly sorted by either time column (see the
   * validation report), so it is preserved instead of being recalculated.
   */
  rankingBasis: RankingBasis;
  /** Which time is displayed as "Tiempo oficial". "Tiempo Gral." in the source = gun time. */
  officialTimeField: TimeField;
  categories: CategoryId[];
  /** Category podiums/ranks are computed per category AND division, like the source file. */
  categoryRankingGroup: "category-division";
  awards: AwardConfig;
  /** Pace bounds (s/km) outside which a result is flagged for review (not modified). */
  suspiciousPace: { minSecondsPerKm: number; maxSecondsPerKm: number };
}

export const RACES: RaceConfig[] = [
  {
    raceId: "1.5k",
    slug: "1.5k",
    name: "1.5K",
    distanceMeters: 1500,
    // No timing file for 1.5K has been supplied.
    resultsAvailable: false,
    rankingBasis: "official-order",
    officialTimeField: "gun",
    categories: [],
    categoryRankingGroup: "category-division",
    awards: { status: "provisional", podiumSize: 3, groups: ["division", "category"], allowMultipleAwards: true },
    suspiciousPace: { minSecondsPerKm: 150, maxSecondsPerKm: 1200 },
  },
  {
    raceId: "5k",
    slug: "5k",
    name: "5K",
    distanceMeters: 5000,
    resultsAvailable: true,
    rankingBasis: "official-order",
    officialTimeField: "gun",
    categories: ["juvenil", "mayor", "master"],
    categoryRankingGroup: "category-division",
    awards: { status: "provisional", podiumSize: 3, groups: ["division", "category"], allowMultipleAwards: true },
    suspiciousPace: { minSecondsPerKm: 150, maxSecondsPerKm: 900 },
  },
];

export interface PrivacyConfig {
  /**
   * Categories that may include minors. Without a confirmed publication policy
   * for minors, these entries are published in restricted form:
   * first name + initials, no club, no indexing, no personalized social
   * preview, no downloadable certificate.
   */
  restrictedCategories: CategoryId[];
  /** Set to true only after the organizer confirms authorization for minors. */
  minorsPublicationAuthorized: boolean;
  /** Allow search engines to index individual athlete pages. */
  indexAthletePages: boolean;
}

export const PRIVACY: PrivacyConfig = {
  restrictedCategories: ["juvenil"],
  minorsPublicationAuthorized: false,
  indexAthletePages: false,
};

export const SITE = {
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  locale: "es-BO",
  defaultPageSize: 50,
  pageSizes: [25, 50, 100],
};

export function getRaceConfig(raceIdOrSlug: string): RaceConfig | undefined {
  return RACES.find((r) => r.raceId === raceIdOrSlug || r.slug === raceIdOrSlug);
}

export function getCategoryConfig(id: string | null | undefined): CategoryConfig | undefined {
  return CATEGORIES.find((c) => c.id === id);
}

export function getDivisionConfig(id: string | null | undefined) {
  return DIVISIONS.find((d) => d.id === id);
}
