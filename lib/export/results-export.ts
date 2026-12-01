/**
 * CSV and PDF exports of results. Only public-dataset fields are exported
 * (restricted names stay abbreviated; no private fields exist here at all).
 */
import { PDFDocument, rgb, type PDFFont } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { EVENT } from "@/config/event";
import { categoryLabel, divisionLabel, entryName, STATUS_LABEL } from "@/lib/data/labels";
import { csvCell } from "@/lib/formatting/text";
import { formatDuration, formatPace } from "@/lib/formatting/time";
import type { PublicEntry } from "@/schemas";
import { rgb01 } from "@/lib/brand/tokens";

export const CSV_HEADERS = [
  "Puesto general",
  "Dorsal",
  "Corredor",
  "Damas/Varones",
  "Categoría",
  "Puesto Damas/Varones",
  "Puesto en categoría",
  "Tiempo oficial",
  "Tiempo chip",
  "Ritmo (min/km)",
  "Estado",
  "Distancia",
];

/** UTF-8 with BOM and ";" separator so Excel in Spanish locales opens it correctly. */
export function resultsCsv(rows: PublicEntry[], raceName: string): string {
  const lines = [CSV_HEADERS.map(csvCell).join(";")];
  for (const e of rows) {
    lines.push(
      [
        e.overallRank ?? "",
        e.bib,
        entryName(e),
        e.division ? divisionLabel(e.division) : "",
        e.categoryId ? categoryLabel(e.categoryId) : "",
        e.divisionRank ?? "",
        e.categoryRank ?? "",
        e.officialTimeMs != null ? formatDuration(e.officialTimeMs) : "",
        e.chipTimeMs != null ? formatDuration(e.chipTimeMs) : e.chipTimeNote ?? "",
        e.paceSecondsPerKm != null ? formatPace(e.paceSecondsPerKm) : "",
        STATUS_LABEL[e.status],
        raceName,
      ]
        .map((v) => csvCell(typeof v === "number" ? String(v) : v))
        .join(";"),
    );
  }
  return "﻿" + lines.join("\r\n") + "\r\n";
}

function fit(text: string, font: PDFFont, size: number, max: number): string {
  if (font.widthOfTextAtSize(text, size) <= max) return text;
  let t = text;
  while (t.length > 1 && font.widthOfTextAtSize(t + "…", size) > max) t = t.slice(0, -1);
  return t + "…";
}

export async function resultsPdf(
  rows: PublicEntry[],
  opts: { raceName: string; scopeLabel: string; fonts: { regular: Uint8Array; semibold: Uint8Array; condensedBold: Uint8Array }; generatedLabel: string },
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const reg = await pdf.embedFont(opts.fonts.regular, { subset: true });
  const semi = await pdf.embedFont(opts.fonts.semibold, { subset: true });
  const cond = await pdf.embedFont(opts.fonts.condensedBold, { subset: true });
  pdf.setTitle(`Resultados ${opts.raceName} — ${EVENT.name}`);
  pdf.setAuthor(EVENT.organizer);
  pdf.setLanguage("es-BO");

  const W = 595.28;
  const H = 841.89;
  const M = 36;
  // Printed on white: Crema-theme ink tokens (oliva-profundo / oliva), arena rules, amarillo accent bar.
  const tok = (n: Parameters<typeof rgb01>[0]) => { const c = rgb01(n); return rgb(c.r, c.g, c.b); };
  const navy = tok("oliva-profundo");
  const ink2 = tok("oliva");
  const line = tok("arena");
  const gold = tok("amarillo");
  const cols: { label: string; w: number; align?: "right"; get: (e: PublicEntry) => string; font?: PDFFont }[] = [
    { label: "Puesto", w: 30, align: "right", get: (e) => String(e.overallRank ?? "—"), font: semi },
    { label: "Dorsal", w: 38, align: "right", get: (e) => e.bib },
    { label: "Corredor", w: 136, get: (e) => entryName(e), font: semi },
    { label: "D/V", w: 28, get: (e) => (e.division === "femenino" ? "D" : e.division === "masculino" ? "V" : "—") },
    { label: "Categoría", w: 52, get: (e) => (e.categoryId ? categoryLabel(e.categoryId) : "—") },
    { label: "P. D/V", w: 34, align: "right", get: (e) => String(e.divisionRank ?? "—") },
    { label: "P. cat.", w: 34, align: "right", get: (e) => String(e.categoryRank ?? "—") },
    { label: "Oficial", w: 46, align: "right", get: (e) => formatDuration(e.officialTimeMs), font: semi },
    { label: "Chip", w: 42, align: "right", get: (e) => (e.chipTimeMs != null ? formatDuration(e.chipTimeMs) : "rev.") },
    { label: "Ritmo", w: 42, align: "right", get: (e) => formatPace(e.paceSecondsPerKm) },
  ];
  const rowH = 17;
  const pages: ReturnType<typeof pdf.addPage>[] = [];
  let page = pdf.addPage([W, H]);
  pages.push(page);
  let y = 0;

  const header = (first: boolean) => {
    y = H - M;
    if (first) {
      page.drawText(EVENT.campaignName, { x: M, y: y - 16, size: 16, font: cond, color: navy });
      page.drawRectangle({ x: M, y: y - 26, width: 40, height: 3, color: gold });
      page.drawText(`Resultados ${opts.raceName} · ${opts.scopeLabel}`, { x: M, y: y - 44, size: 10.5, font: semi, color: navy });
      page.drawText(`${EVENT.city}, 29 de noviembre de 2026 · ${opts.generatedLabel}`, { x: M, y: y - 58, size: 8.5, font: reg, color: ink2 });
      y -= 78;
    } else {
      page.drawText(`${EVENT.campaignName} · Resultados ${opts.raceName}`, { x: M, y: y - 10, size: 8.5, font: reg, color: ink2 });
      y -= 24;
    }
    let x = M;
    for (const c of cols) {
      const tw = semi.widthOfTextAtSize(c.label, 7.5);
      page.drawText(c.label.toUpperCase(), { x: c.align === "right" ? x + c.w - tw - 4 : x, y: y - 10, size: 7, font: semi, color: ink2 });
      x += c.w + 4;
    }
    y -= 15;
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.8, color: navy });
  };

  header(true);
  for (const e of rows) {
    if (y - rowH < M + 20) {
      page = pdf.addPage([W, H]);
      pages.push(page);
      header(false);
    }
    let x = M;
    for (const c of cols) {
      const font = c.font ?? reg;
      const text = fit(c.get(e), font, 8.5, c.w);
      const tw = font.widthOfTextAtSize(text, 8.5);
      page.drawText(text, { x: c.align === "right" ? x + c.w - tw : x, y: y - 12, size: 8.5, font, color: navy });
      x += c.w + 4;
    }
    y -= rowH;
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.4, color: line });
  }
  if (rows.length === 0) page.drawText("Sin resultados para este filtro.", { x: M, y: y - 20, size: 10, font: reg, color: ink2 });

  pages.forEach((p, i) => {
    const label = `Página ${i + 1} de ${pages.length}`;
    p.drawText(label, { x: W - M - reg.widthOfTextAtSize(label, 8), y: M - 14, size: 8, font: reg, color: ink2 });
    p.drawText("Tiempo oficial = tiempo general. “rev.” = tiempo chip en revisión.", { x: M, y: M - 14, size: 8, font: reg, color: ink2 });
  });
  return pdf.save();
}
