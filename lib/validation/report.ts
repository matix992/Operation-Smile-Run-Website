import type { PipelineOutput } from "@/lib/ingest/pipeline";
import type { PublicDataset } from "@/schemas";


/**
 * Markdown validation report. With includeNames=false it references athletes
 * by dorsal and entryId only, so it is safe to commit.
 */
export function renderReport(out: PipelineOutput, dataset: PublicDataset, opts: { includeNames: boolean; generatedAt: string }): string {
  const nameOf = new Map(out.entries.map((e) => [e.entryId, e.fullName]));
  const lines: string[] = [];
  const blocking = out.issues.filter((i) => i.level === "blocking");
  const warnings = out.issues.filter((i) => i.level === "warning");
  const infos = out.issues.filter((i) => i.level === "info");

  lines.push(`# Informe de validación de datos`);
  lines.push("");
  lines.push(`Generado: ${opts.generatedAt} · Versión de datos públicos: \`${dataset.version}\``);
  lines.push(opts.includeNames ? "\n> PRIVADO: contiene nombres completos. No publicar.\n" : "\n> Versión pública: los atletas se identifican por dorsal y entryId.\n");

  lines.push(`## Resumen`);
  lines.push("");
  lines.push(`| Distancia | Filas en origen | Importadas | Identificadas | Sin identificar | Llegadas clasificadas | Estado desconocido | Hora de partida (planilla) |`);
  lines.push(`|---|---|---|---|---|---|---|---|`);
  for (const r of out.races) {
    lines.push(`| ${r.raceId} | ${r.sourceRows} | ${r.imported} | ${r.identified} | ${r.unidentified} | ${r.finishers} | ${r.unknownStatus} | ${r.startTimeLocal ?? "—"} |`);
  }
  lines.push("");
  lines.push(`- Distancias sin archivo de resultados: ${dataset.races.filter((r) => !r.resultsAvailable).map((r) => r.raceId).join(", ") || "ninguna"}`);
  lines.push(`- Errores bloqueantes: **${blocking.length}** · Advertencias: **${warnings.length}** · Notas: ${infos.length}`);
  lines.push(`- Identificadores nuevos asignados en esta importación: ${out.idsCreated}`);
  lines.push(`- Correcciones aplicadas: ${out.correctionsApplied.length}`);
  lines.push(`- Publicación: ${dataset.entries.filter((e) => e.visibility === "public").length} públicas, ${dataset.entries.filter((e) => e.visibility === "restricted").length} restringidas (categorías con posibles menores), ${dataset.entries.filter((e) => e.visibility === "anonymous").length} sin identificar`);
  lines.push("");
  lines.push(`### Archivos de origen`);
  for (const [file, sum] of Object.entries(out.checksums)) lines.push(`- \`${file}\` — sha256 \`${sum}\``);
  lines.push("");

  const fmt = (i: PipelineOutput["issues"][number]) => {
    const who = i.entryId && opts.includeNames && nameOf.get(i.entryId) ? ` — ${nameOf.get(i.entryId)}` : "";
    const ref = [i.bib ? `dorsal ${i.bib}` : null, i.entryId, i.source].filter(Boolean).join(" · ");
    return `- **${i.code}** ${i.message}${ref ? ` _(${ref}${who})_` : ""}`;
  };

  lines.push(`## Errores bloqueantes`);
  lines.push(blocking.length ? blocking.map(fmt).join("\n") : "Ninguno.");
  lines.push("");
  lines.push(`## Registros que requieren revisión manual`);
  lines.push(warnings.length ? warnings.map(fmt).join("\n") : "Ninguno.");
  lines.push("");
  lines.push(`## Podios: comparación con la planilla oficial por categorías`);
  for (const g of dataset.awards) {
    lines.push(`- ${g.label} (${g.raceId}): ${g.withheldReason ? "**retenido** — " + g.withheldReason : "coincide / sin registro oficial que contradiga"} · ${g.podium.length} puestos de podio de ${g.finishers} llegadas`);
  }
  lines.push("");
  lines.push(`## Notas detalladas`);
  lines.push(infos.length ? infos.map(fmt).join("\n") : "Ninguna.");
  lines.push("");
  return lines.join("\n");
}
