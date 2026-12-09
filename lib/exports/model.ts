/**
 * Participant export model: the single, validated snapshot of one runner's
 * result that the certificate (PDF/PNG), the Instagram Story (PNG), their
 * previews and their file names are built from.
 *
 * Everything comes from the published dataset (data/public/results.json):
 * names are already privacy-filtered, ranks, pace and awards come from the
 * pipeline engines. Nothing is recalculated or guessed here; a value that is
 * missing stays missing (null), and a result that is not a valid finish is
 * not exportable.
 *
 * Pure module (no server-only imports), so it is unit-tested directly.
 */
import { z } from "zod";
import { CATEGORIES, DIVISIONS, EVENT, getRaceConfig, PRIVACY, type PrivacyConfig } from "@/config/event";
import { finishClockFrom } from "@/lib/formatting/dates";
import { formatDuration, formatPace } from "@/lib/formatting/time";
import { AwardGroup, Category, Division, PublicEntry, PublicRace } from "@/schemas";

/**
 * Bump when the certificate or Story artwork changes: it is part of every
 * cache key and ETag, so browsers and the CDN fetch the new design.
 */
export const EXPORT_TEMPLATE_VERSION = "2026-12-08.1";

export const PodiumPlace = z.union([z.literal(1), z.literal(2), z.literal(3)]);
export type PodiumPlace = z.infer<typeof PodiumPlace>;

export const ExportPodium = z.object({
  position: PodiumPlace,
  /** "category": category podium (Mayor Damas). "general": overall podium of the gender (General Damas). */
  kind: z.enum(["category", "general"]),
  /** Award group label from the awards engine: "Juvenil Varones", "General Damas". */
  label: z.string().min(1),
  groupId: z.string(),
  status: z.enum(["provisional", "confirmed"]),
});
export type ExportPodium = z.infer<typeof ExportPodium>;

const rank = z.number().int().positive();
const count = z.number().int().positive();

export const ParticipantExportData = z
  .object({
    participantId: z.string().min(1),
    eventId: z.string().min(1),
    /** Published dataset version the snapshot was taken from. */
    resultRevision: z.string().min(1),
    templateVersion: z.string().min(1),
    /** Hash of every value below and the template version (cache keys, stale checks). */
    fingerprint: z.string().regex(/^[0-9a-f]{8}$/),
    /** Only when the full name is public (adults). Never set for restricted names. */
    fullName: z.string().min(1).nullable(),
    /** The name shown on the site: full name, or first name + initials for restricted entries. */
    publicDisplayName: z.string().min(1),
    visibility: z.enum(["public", "restricted"]),
    bibNumber: z.string().regex(/^\d{1,6}$/),
    /** As printed on the bib: zero-padded to three digits ("026"). */
    bibPrinted: z.string().regex(/^\d{3,6}$/),
    gender: Division,
    genderLabel: z.string().min(1),
    categoryId: Category.nullable(),
    categoryName: z.string().min(1).nullable(),
    /** "Mayor Damas" */
    categoryLabel: z.string().min(1).nullable(),
    distanceId: z.string().min(1),
    distanceMeters: z.number().positive(),
    /** "5 km", "1,5 km" */
    distanceLabel: z.string().min(1),
    /** "5,0", "1,5" (Story) */
    distanceKmFixed: z.string().min(1),
    /** "5K", "1.5K" (the bib) */
    distanceBib: z.string().min(1),
    officialTimeSeconds: z.number().positive(),
    officialTimeFormatted: z.string().regex(/^\d{1,2}(:\d{2}){1,2}$/),
    chipTimeSeconds: z.number().positive().nullable(),
    chipTimeFormatted: z.string().nullable(),
    /** Local wall time at the finish, "07:25" (America/La_Paz). Null when not recorded. */
    finishTimeFormatted: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
    paceSecondsPerKilometer: z.number().positive(),
    paceFormatted: z.string().regex(/^\d{1,2}:[0-5]\d$/),
    overallRank: rank,
    overallParticipantCount: count,
    genderRank: rank,
    genderParticipantCount: count,
    categoryRank: rank.nullable(),
    categoryParticipantCount: count.nullable(),
    finishStatus: z.literal("FINISHED"),
    isPodiumWinner: z.boolean(),
    podiumPosition: PodiumPlace.nullable(),
    podium: ExportPodium.nullable(),
    resultsStatus: z.enum(["provisional", "confirmed"]),
    eventName: z.string().min(1),
    eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    /** "29 · 11 · 2026" */
    eventDateDisplay: z.string().min(1),
    /** "29.11.2026" */
    eventDateShort: z.string().min(1),
    eventLocation: z.string().min(1),
  })
  .superRefine((d, ctx) => {
    const bad = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    if (d.overallRank > d.overallParticipantCount) bad("overallRank", "puesto general mayor que el total");
    if (d.genderRank > d.genderParticipantCount) bad("genderRank", "puesto por género mayor que el total");
    if (d.genderParticipantCount > d.overallParticipantCount) bad("genderParticipantCount", "más corredores por género que en total");
    if ((d.categoryRank == null) !== (d.categoryParticipantCount == null)) bad("categoryRank", "puesto de categoría sin total (o al revés)");
    if (d.categoryRank != null && d.categoryParticipantCount != null && d.categoryRank > d.categoryParticipantCount) bad("categoryRank", "puesto de categoría mayor que el total");
    if (d.isPodiumWinner !== (d.podium != null) || d.podiumPosition !== (d.podium?.position ?? null)) bad("podium", "podio inconsistente");
    if (d.visibility === "restricted" && d.fullName != null) bad("fullName", "nombre completo en una entrada restringida");
  });
export type ParticipantExportData = z.infer<typeof ParticipantExportData>;

export type IneligibleReason = "results-unavailable" | "anonymous" | "restricted" | "dns" | "dnf" | "dq" | "pending" | "incomplete";

export type ExportResolution =
  | { eligible: true; data: ParticipantExportData }
  | { eligible: false; reason: IneligibleReason; message: string; /** Internal detail for the audit report (never shown). */ detail?: string };

/** Participant-facing explanation for each reason (runner page). */
export const INELIGIBLE_MESSAGE: Record<IneligibleReason, string> = {
  "results-unavailable": "Los resultados de esta distancia aún no están publicados. Tu certificado y tu historia estarán disponibles cuando lo estén.",
  anonymous: "Este resultado no está asociado a una inscripción verificada, por eso no podemos generar un certificado personalizado.",
  restricted:
    "Para cuidar a quienes corren siendo menores de edad, mostramos solo el primer nombre y las iniciales, y el certificado y la historia se habilitarán cuando la organización lo autorice.",
  dns: "Este resultado figura como «No largó». El certificado y la historia son para quienes cruzan la meta. ¡Te esperamos en la próxima!",
  dnf: "Este resultado figura como «No finalizó», por eso no hay certificado de llegada. Llegar hasta aquí también cuenta: te esperamos en la próxima.",
  dq: "Este resultado figura como «Descalificado», por eso no hay certificado ni historia. Si crees que es un error, solicita una revisión.",
  pending: "Tu certificado estará disponible cuando tu resultado haya sido validado.",
  incomplete: "Tu certificado estará disponible cuando tu resultado haya sido validado.",
};

export interface ExportContext {
  /** Published dataset version. */
  datasetVersion: string;
  /** The race's published summary (start time, availability). */
  race: PublicRace | undefined;
  /** Published award groups (for podium status and withheld podiums). */
  awardGroups: AwardGroup[];
  /** Defaults to EVENT.publicationStatus. */
  publicationStatus?: "provisional" | "official";
  /** Defaults to PRIVACY. */
  privacy?: PrivacyConfig;
}

// ------------------------------------------------------------------ formatting

/** "5 km", "1,5 km" */
export function formatKm(meters: number): string {
  return `${(meters / 1000).toLocaleString("es-BO", { maximumFractionDigits: 2 })} km`;
}

/** "5,0", "1,5" */
export function formatKmFixed(meters: number): string {
  return (meters / 1000).toLocaleString("es-BO", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** "29 · 11 · 2026" and "29.11.2026" from an ISO date (wall date, no timezone shift). */
export function eventDateParts(iso: string) {
  const [y, m, d] = iso.split("-");
  return { display: `${d} · ${m} · ${y}`, short: `${d}.${m}.${y}` };
}

/** Bib as printed: three digits at least ("026"). */
export function bibPrinted(bib: string): string {
  return bib.padStart(3, "0");
}

/** 32-bit FNV-1a, hex. Deterministic in every runtime (no node:crypto in the client bundle). */
export function fnv1a(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

// ------------------------------------------------------------------ podium

/**
 * The runner's podium for the exports, from the published awards (the awards
 * engine applies the official rules: per distance, gender and category, ties,
 * and the no-double-award rule). A category podium is preferred when a runner
 * holds both kinds (only possible with allowMultipleAwards). Positions beyond
 * 3 and withheld podiums give no podium variant.
 */
export function resolvePodium(e: Pick<PublicEntry, "awards" | "status">, groups: AwardGroup[]): ExportPodium | null {
  if (e.status !== "FINISHED") return null;
  const candidates = e.awards
    .map((a) => {
      const g = groups.find((x) => x.groupId === a.groupId);
      if (!g || g.withheldReason) return null;
      if (a.position < 1 || a.position > 3) return null;
      if (!g.podium.some((p) => p.position === a.position)) return null;
      return { position: a.position as PodiumPlace, kind: g.kind === "category" ? ("category" as const) : ("general" as const), label: a.label, groupId: a.groupId, status: g.status };
    })
    .filter((x): x is NonNullable<typeof x> => x != null)
    .sort((a, b) => (a.kind === b.kind ? a.position - b.position : a.kind === "category" ? -1 : 1));
  return candidates[0] ?? null;
}

// ------------------------------------------------------------------ adapter

function ineligible(reason: IneligibleReason, detail?: string): ExportResolution {
  return { eligible: false, reason, message: INELIGIBLE_MESSAGE[reason], ...(detail ? { detail } : {}) };
}

/**
 * Builds and validates the export snapshot of one published entry, or says
 * why the runner cannot get a completion certificate / Story.
 */
export function resolveExport(e: PublicEntry, ctx: ExportContext): ExportResolution {
  const race = getRaceConfig(e.raceId);
  const privacy = ctx.privacy ?? PRIVACY;
  if (!race || !ctx.race?.resultsAvailable) return ineligible("results-unavailable");
  if (e.visibility === "anonymous" || !e.displayName) return ineligible("anonymous");
  switch (e.status) {
    case "DNS":
      return ineligible("dns");
    case "DNF":
      return ineligible("dnf");
    case "DQ":
      return ineligible("dq");
    case "UNKNOWN":
      return ineligible("pending");
    default:
      break;
  }
  if (e.visibility === "restricted" && !(privacy.minorsExportsWithInitials || privacy.minorsPublicationAuthorized)) return ineligible("restricted");
  // The publish step decides who may download (privacy). Respect it even if the config changed since.
  if (!e.certificateAvailable) return e.visibility === "restricted" ? ineligible("restricted") : ineligible("pending", "certificateAvailable=false");

  const missing = [
    e.officialTimeMs == null && "tiempo oficial",
    e.paceSecondsPerKm == null && "ritmo",
    e.overallRank == null && "puesto general",
    e.overallRankPopulation == null && "total general",
    e.division == null && "género",
    e.divisionRank == null && "puesto por género",
    e.divisionRankPopulation == null && "total por género",
  ].filter(Boolean);
  if (missing.length) return ineligible("incomplete", `faltan: ${missing.join(", ")}`);

  const division = DIVISIONS.find((d) => d.id === e.division)!;
  const category = e.categoryId ? CATEGORIES.find((c) => c.id === e.categoryId) : undefined;
  const podium = resolvePodium(e, ctx.awardGroups);
  const publication = ctx.publicationStatus ?? EVENT.publicationStatus;
  const resultsStatus = publication === "official" && (!podium || podium.status === "confirmed") ? "confirmed" : "provisional";
  const date = eventDateParts(EVENT.date);

  const body = {
    participantId: e.entryId,
    eventId: EVENT.eventId,
    resultRevision: ctx.datasetVersion,
    templateVersion: EXPORT_TEMPLATE_VERSION,
    fullName: e.visibility === "public" ? e.displayName : null,
    publicDisplayName: e.displayName,
    visibility: e.visibility,
    bibNumber: e.bib,
    bibPrinted: bibPrinted(e.bib),
    gender: division.id,
    genderLabel: division.label,
    categoryId: category ? category.id : null,
    categoryName: category ? category.label : null,
    categoryLabel: category ? `${category.label} ${division.label}` : null,
    distanceId: race.raceId,
    distanceMeters: race.distanceMeters,
    distanceLabel: formatKm(race.distanceMeters),
    distanceKmFixed: formatKmFixed(race.distanceMeters),
    distanceBib: race.name,
    officialTimeSeconds: e.officialTimeMs! / 1000,
    officialTimeFormatted: formatDuration(e.officialTimeMs),
    chipTimeSeconds: e.chipTimeMs != null ? e.chipTimeMs / 1000 : null,
    chipTimeFormatted: e.chipTimeMs != null ? formatDuration(e.chipTimeMs) : null,
    finishTimeFormatted: finishClockFrom(ctx.race.startTimeLocal, e.gunTimeMs),
    paceSecondsPerKilometer: e.paceSecondsPerKm!,
    paceFormatted: formatPace(e.paceSecondsPerKm),
    overallRank: e.overallRank!,
    overallParticipantCount: e.overallRankPopulation!,
    genderRank: e.divisionRank!,
    genderParticipantCount: e.divisionRankPopulation!,
    categoryRank: category ? e.categoryRank : null,
    categoryParticipantCount: category ? e.categoryRankPopulation : null,
    finishStatus: "FINISHED" as const,
    isPodiumWinner: podium != null,
    podiumPosition: podium?.position ?? null,
    podium,
    resultsStatus,
    eventName: EVENT.campaignName.replace(/\s+\d{4}$/, ""),
    eventDate: EVENT.date,
    eventDateDisplay: date.display,
    eventDateShort: date.short,
    eventLocation: EVENT.city,
  } satisfies Omit<ParticipantExportData, "fingerprint">;

  const parsed = ParticipantExportData.safeParse({ ...body, fingerprint: fnv1a(JSON.stringify(body)) });
  if (!parsed.success) return ineligible("incomplete", parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
  return { eligible: true, data: parsed.data };
}

// ------------------------------------------------------------------ file names

export type ExportKind = "certificado" | "historia";

/** Certificado_OPSRUN26_Dorsal-132.pdf · Certificado_Podio_1_OPSRUN26_Dorsal-275.pdf · Historia_…png */
export function exportFilename(d: Pick<ParticipantExportData, "bibNumber" | "podiumPosition">, kind: ExportKind, ext: "pdf" | "png"): string {
  const base = kind === "certificado" ? "Certificado" : "Historia";
  const podium = d.podiumPosition ? `_Podio_${d.podiumPosition}` : "";
  const bib = d.bibNumber.replace(/\D/g, "");
  return `${base}${podium}_OPSRUN26_Dorsal-${bib}.${ext}`;
}
