/** Spanish display labels shared by pages, exports and certificates. */
import { getCategoryConfig, getDivisionConfig, getRaceConfig } from "@/config/event";
import type { PublicEntry, ResultStatus } from "@/schemas";

export const STATUS_LABEL: Record<ResultStatus, string> = {
  FINISHED: "Finalizó",
  DNS: "No largó",
  DNF: "No finalizó",
  DQ: "Descalificado",
  UNKNOWN: "En verificación",
};

/** URL slugs for categories. "mayores" is still accepted for links shared before the redesign. */
export const CATEGORY_SLUG: Record<string, string> = { juvenil: "juvenil", mayor: "mayor", master: "master", ninos: "ninos" };
export const CATEGORY_FROM_SLUG: Record<string, string> = { juvenil: "juvenil", mayores: "mayor", mayor: "mayor", master: "master", ninos: "ninos" };

/** URL slug for a division id: femenino -> damas. */
export function divisionSlug(id: string | null | undefined): string | null {
  return getDivisionConfig(id)?.slug ?? null;
}

/** Status label and chip tone (design-system Chip): red only for DNF/DSQ. */
export function statusTone(status: ResultStatus): "danger" | "outline" | "neutral" {
  return status === "DNF" || status === "DQ" ? "danger" : status === "DNS" ? "outline" : "neutral";
}

export function raceName(raceId: string): string {
  return getRaceConfig(raceId)?.name ?? raceId;
}

export function divisionLabel(id: string | null | undefined): string {
  return getDivisionConfig(id)?.label ?? "—";
}

export function divisionShort(id: string | null | undefined): string {
  return getDivisionConfig(id)?.short ?? "—";
}

export function categoryLabel(id: string | null | undefined): string {
  return getCategoryConfig(id)?.label ?? "—";
}

export function categoryWithAges(id: string | null | undefined): string {
  const c = getCategoryConfig(id);
  return c ? `${c.label} (${c.ageLabel})` : "—";
}

/** "Mayor · Damas" */
export function groupShort(e: Pick<PublicEntry, "categoryId" | "division">): string {
  if (!e.categoryId) return "Sin categoría";
  return `${categoryLabel(e.categoryId)} · ${divisionLabel(e.division)}`;
}

export function entryName(e: Pick<PublicEntry, "displayName">): string {
  return e.displayName ?? "Corredor sin identificar";
}

/** Category with the gender label, as podium chips read: "Mayor Damas". */
export function categoryDivisionLabel(e: Pick<PublicEntry, "categoryId" | "division">): string {
  if (!e.categoryId) return "Sin categoría";
  return `${categoryLabel(e.categoryId)} ${e.division ? divisionLabel(e.division) : ""}`.trim();
}

/** Bib as printed on the dorsal: zero-padded to three digits ("026"). */
export function bibDisplay(bib: string): string {
  return bib.padStart(3, "0");
}

export function rankText(rank: number | null, population: number | null): string {
  return rank != null && population != null ? `${rank} de ${population}` : "—";
}
