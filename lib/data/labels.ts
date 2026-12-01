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

/** URL slugs for categories ("mayores" reads better than "mayor"). */
export const CATEGORY_SLUG: Record<string, string> = { juvenil: "juvenil", mayor: "mayores", master: "master" };
export const CATEGORY_FROM_SLUG: Record<string, string> = { juvenil: "juvenil", mayores: "mayor", mayor: "mayor", master: "master" };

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

/** "Mayores · F" */
export function groupShort(e: Pick<PublicEntry, "categoryId" | "division">): string {
  if (!e.categoryId) return "Sin categoría";
  return `${categoryLabel(e.categoryId)} · ${divisionShort(e.division)}`;
}

export function entryName(e: Pick<PublicEntry, "displayName">): string {
  return e.displayName ?? "Atleta sin identificar";
}

export function rankText(rank: number | null, population: number | null): string {
  return rank != null && population != null ? `${rank} de ${population}` : "—";
}
