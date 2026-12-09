import "server-only";
/**
 * Export snapshots from the published dataset (the same data the pages read).
 * The certificate and Story routes, the runner page and the audit use this, so
 * the page, the PDF and the PNG of one dataset version always agree.
 */
import { getAwardGroups, getDataset, getRace } from "@/lib/data/results";
import type { PublicEntry } from "@/schemas";
import { resolveExport, type ExportResolution } from "./model";

export function exportFor(e: PublicEntry): ExportResolution {
  return resolveExport(e, {
    datasetVersion: getDataset().version,
    race: getRace(e.raceId)?.stats,
    awardGroups: getAwardGroups(e.raceId),
  });
}
