import type { PublicDataset } from "@/schemas";
import { formatDuration } from "@/lib/formatting/time";

/** Human-readable preview of what changes between two public datasets. */
export function diffDatasets(prev: PublicDataset | null, next: PublicDataset): string {
  if (!prev) return `  (sin versión publicada) ${next.entries.length} registros nuevos.`;
  if (prev.version === next.version) return "  Sin cambios (versión idéntica).";
  const lines: string[] = [];
  const before = new Map(prev.entries.map((e) => [e.entryId, e]));
  const after = new Map(next.entries.map((e) => [e.entryId, e]));
  for (const [id, e] of after) {
    const p = before.get(id);
    if (!p) {
      lines.push(`  + ${id} dorsal ${e.bib} (nuevo)`);
      continue;
    }
    const changes: string[] = [];
    if (p.displayName !== e.displayName) changes.push("nombre");
    if (p.bib !== e.bib) changes.push(`dorsal ${p.bib}→${e.bib}`);
    if (p.officialTimeMs !== e.officialTimeMs) changes.push(`tiempo ${formatDuration(p.officialTimeMs)}→${formatDuration(e.officialTimeMs)}`);
    if (p.chipTimeMs !== e.chipTimeMs) changes.push(`chip ${formatDuration(p.chipTimeMs)}→${formatDuration(e.chipTimeMs)}`);
    if (p.overallRank !== e.overallRank) changes.push(`general ${p.overallRank}→${e.overallRank}`);
    if (p.divisionRank !== e.divisionRank) changes.push(`género ${p.divisionRank}→${e.divisionRank}`);
    if (p.categoryRank !== e.categoryRank) changes.push(`categoría ${p.categoryRank}→${e.categoryRank}`);
    if (p.categoryId !== e.categoryId || p.division !== e.division) changes.push("categoría/género");
    if (p.visibility !== e.visibility) changes.push(`visibilidad ${p.visibility}→${e.visibility}`);
    if (JSON.stringify(p.awards) !== JSON.stringify(e.awards)) changes.push("premios");
    if (changes.length) lines.push(`  ~ ${id} dorsal ${e.bib}: ${changes.join(", ")}`);
  }
  for (const [id, p] of before) if (!after.has(id)) lines.push(`  - ${id} dorsal ${p.bib} (eliminado)`);
  return lines.length ? lines.join("\n") : "  Solo cambian metadatos.";
}
