/**
 * The A4 landscape certificate (participation or podium), as designed in
 * EXAMPLES/Certificado · participante|ganador. One layout for the vector PDF
 * and the PNG preview.
 *
 * Coordinates are the design's (1123 × 794 = A4 at 96 dpi, the references at
 * 1×); `certificateScene(d, k, m)` scales them by `k` (PDF: 0.75 → points).
 */
import { OPS_RUN_LOGO, TIGO_LOGO } from "@/lib/brand/logos";
import { MACOR, OS_BOLIVIA, OS_GLOBE, PEP } from "@/lib/brand/artwork";
import { artwork } from "@/lib/brand/tokens";
import type { ParticipantExportData } from "@/lib/exports/model";
import { badgeData, badgePrims } from "./badge";
import { BIB_RATIO, bibPrims } from "./bib";
import { fitDisplayText, outlinePrim, textPrim, wrapRuns, type Metrics, type Prim, type Run } from "./prims";

export const A4_DESIGN = { width: 1123, height: 794 } as const;

/** What the certificate shows: a subset of the export model. */
export type CertificateInput = Pick<
  ParticipantExportData,
  | "publicDisplayName"
  | "bibNumber"
  | "bibPrinted"
  | "genderLabel"
  | "categoryLabel"
  | "distanceLabel"
  | "distanceBib"
  | "officialTimeFormatted"
  | "finishTimeFormatted"
  | "paceFormatted"
  | "overallRank"
  | "overallParticipantCount"
  | "genderRank"
  | "genderParticipantCount"
  | "categoryRank"
  | "categoryParticipantCount"
  | "podium"
  | "resultsStatus"
  | "eventName"
  | "eventDateDisplay"
  | "eventLocation"
>;

export function certificateTitle(d: Pick<CertificateInput, "podium">): string {
  return d.podium ? "Certificado de podio" : "Certificado de participación";
}

type Logo = { width: number; height: number; layers: readonly string[] };

function logoPrims(l: Logo, x: number, y: number, h: number, fills: string[], k: number): Prim[] {
  const s = (h * k) / l.height;
  return l.layers.map((d, i) => ({ kind: "path" as const, x: x * k, y: y * k, scale: s, vw: l.width, vh: l.height, d, fill: fills[i] ?? fills[0]! }));
}

export function certificateScene(d: CertificateInput, k: number, m: Metrics): Prim[] {
  const u = (v: number) => v * k;
  const W = A4_DESIGN.width;
  const H = A4_DESIGN.height;
  const yellow = artwork("amarillo-evento");
  const ink = artwork("tinta");
  const logoInk = artwork("logo");
  const out: Prim[] = [];
  const text = (t: string, font: Parameters<typeof textPrim>[2], size: number, x: number, y: number, align: Parameters<typeof textPrim>[6], fill: string, tr = 0) =>
    textPrim(m, t, font, u(size), u(x), u(y), align, fill, tr);

  // Paper, strips, inner border
  out.push({ kind: "rect", x: 0, y: 0, w: u(W), h: u(H), fill: "#ffffff" });
  out.push({ kind: "rect", x: 0, y: 0, w: u(W), h: u(14), fill: yellow });
  out.push({ kind: "rect", x: 0, y: u(H - 14), w: u(W), h: u(14), fill: yellow });

  // Watermark: the bib number, outlined, bottom right inside the border.
  const wmSize = 234 / m.capHeight("bibNum");
  const wmW = m.outlineWidth(d.bibPrinted, "bibNum", wmSize);
  out.push({
    kind: "group",
    clip: { x: u(31), y: u(31), w: u(1061), h: u(732) },
    children: [outlinePrim(m, d.bibPrinted, "bibNum", u(wmSize), u(1078 - wmW), u(749), undefined, { color: artwork("marca-agua"), width: u(2) })],
  });
  out.push({ kind: "rect", x: u(30.5), y: u(30.5), w: u(1062), h: u(733), r: u(5), stroke: artwork("borde"), strokeWidth: u(1.2) });

  // Header: smile logo · event, date and city
  const ls = u(163.5) / OPS_RUN_LOGO.width;
  out.push({ kind: "path", x: u(71), y: u(63), scale: ls, vw: OPS_RUN_LOGO.width, vh: OPS_RUN_LOGO.height, d: OPS_RUN_LOGO.mark, fill: yellow });
  out.push({ kind: "path", x: u(71), y: u(63), scale: ls, vw: OPS_RUN_LOGO.width, vh: OPS_RUN_LOGO.height, d: OPS_RUN_LOGO.text, fill: ink });
  out.push(text(d.eventName.toLocaleUpperCase("es"), "sansXBold", 14.6, 1050, 91, "right", ink, 0.16));
  out.push(text(`${d.eventDateDisplay} — ${d.eventLocation.toLocaleUpperCase("es")}`, "sansXBold", 12.9, 1050, 112.5, "right", artwork("texto-tenue"), 0.2));

  // Title, presentation, name
  out.push(text(certificateTitle(d), "serif", 54.5, 70, 227.5, "left", ink));
  out.push(text("Se otorga el presente a", "sans", 17.1, 71, 274, "left", artwork("texto-suave"), 0.06));

  // Paragraph with the bold facts (laid out first: its height bounds a two-line name)
  const runs: Run[] = [
    { text: "por completar la carrera de ", font: "sans" },
    { text: d.distanceLabel, font: "sansBold" },
    { text: " de la Carrera Operación Sonrisa, carrera benéfica a favor de la Fundación Operación Sonrisa Bolivia, con el dorsal ", font: "sans" },
    { text: d.bibNumber, font: "sansBold" },
    ...(d.categoryLabel
      ? ([
          { text: " en la categoría ", font: "sans" },
          { text: d.categoryLabel, font: "sansBold" },
          { text: ".", font: "sans" },
        ] as Run[])
      : ([{ text: ".", font: "sans" }] as Run[])),
  ];
  const paraLines = wrapRuns(m, runs, 17.1, 0, 0, 632, 26.5, "#000000").lines;

  // Name: one line on baseline 369; a long name shrinks, then takes two lines.
  // Two lines start under "Se otorga el presente a" (cap top at 298) and push
  // the underline and paragraph down, at most until the paragraph's last
  // baseline reaches 540 (the result rules are at 560).
  const name = d.publicDisplayName.toLocaleUpperCase("es");
  // Keep clear of the bib (left edge ≈ 755) and, on podium certificates, of the badge (left edge ≈ 702).
  const nameMax = d.podium ? 620 : 675;
  const fit = fitDisplayText(m, name, "name", 101.4, 64, nameMax, { twoLineMax: 63 });
  const capEm = m.capHeight("name");
  let dy = 0;
  if (fit.lines.length === 1) {
    out.push(text(fit.lines[0]!, "name", fit.size, 69.5, 369, "left", ink));
  } else {
    const nameTop = 298;
    const slack = Math.max(0, 540 - (442 + (paraLines - 1) * 26.5));
    const size = Math.min(fit.size, (369 + slack - nameTop) / (2.22 * capEm));
    const cap = capEm * size;
    out.push(text(fit.lines[0]!, "name", size, 69.5, nameTop + cap, "left", ink));
    out.push(text(fit.lines[1]!, "name", size, 69.5, nameTop + cap * 2.22, "left", ink));
    dy = Math.max(0, nameTop + cap * 2.22 - 369);
  }
  out.push({ kind: "rect", x: u(70), y: u(400.5 + dy), w: u(90), h: u(6), fill: yellow });
  out.push(...wrapRuns(m, runs, u(17.1), u(70.5), u(442 + dy), u(632), u(26.5), artwork("texto"), { sansBold: ink }).prims);

  // Bib (and the podium badge over its lower-left corner)
  const bibW = 299.5;
  const bibH = bibW * BIB_RATIO;
  const bcx = 909.4;
  const bcy = 306.1;
  const bx = bcx - bibW / 2;
  const by = bcy - bibH / 2;
  out.push({
    kind: "group",
    rotate: { deg: 3.93, cx: u(bcx), cy: u(bcy) },
    children: [
      { kind: "shadow", x: u(bx), y: u(by), w: u(bibW), h: u(bibH), r: u(2), dx: 0, dy: u(9), blur: u(26), color: "#000000", opacity: 0.28 },
      ...bibPrims({ bib: d.bibPrinted, distance: d.distanceBib }, u(bx), u(by), u(bibW), m),
    ],
  });
  if (d.podium) out.push(...badgePrims(badgeData(d.podium, d.genderLabel), u(782), u(420), k, m));

  // Figures: four columns under a rule
  const cols = [
    { x: 70, w: 242 },
    { x: 338.5, w: 220.5 },
    { x: 585.5, w: 220 },
    { x: 832, w: 220.5 },
  ];
  const label = (i: number, t: string) => text(t, "sansXBold", 12.9, cols[i]!.x, 589, "left", ink, 0.2);
  const sub = (i: number, t: string, y = 667) => text(t, "sans", 14.7, cols[i]!.x, y, "left", artwork("texto-suave"));
  const value = (i: number, t: string, cap: number, y: number) => {
    let size = cap / m.capHeight("name");
    const w = m.width(t, "name", u(size));
    if (w > u(cols[i]!.w - 6)) size *= u(cols[i]!.w - 6) / w;
    return text(t, "name", size, cols[i]!.x - 1, y, "left", ink, -0.02);
  };
  for (const c of cols) out.push({ kind: "rect", x: u(c.x), y: u(560), w: u(c.w), h: u(2.2), fill: ink });

  out.push(label(0, "TIEMPO OFICIAL"), value(0, d.officialTimeFormatted, 42, 650));
  if (d.finishTimeFormatted) out.push(sub(0, `Llegada ${d.finishTimeFormatted}`, 681));
  out.push(label(1, "RITMO"), value(1, d.paceFormatted, 32, 638.5), sub(1, "min/km"));
  out.push(label(2, "PUESTO GENERAL"), value(2, String(d.overallRank), 32, 638.5), sub(2, `de ${d.overallParticipantCount}`));
  const cat = d.categoryRank != null && d.categoryParticipantCount != null ? ` · categoría ${d.categoryRank} de ${d.categoryParticipantCount}` : "";
  out.push(label(3, `PUESTO ${d.genderLabel.toLocaleUpperCase("es")}`), value(3, String(d.genderRank), 32, 638.5), sub(3, `de ${d.genderParticipantCount}${cat}`));

  // Footer: organizers · status · sponsors
  const tag = (t: string, x: number, align: "left" | "center" = "left", fill = artwork("etiqueta"), size = 10.7, tr = 0.226) => text(t, "sansXBold", size, x, 725, align, fill, tr);
  out.push(tag("ORGANIZA", 70.5));
  out.push(...logoPrims(PEP, 165.5, 708, 27.5, [logoInk], k));
  out.push(...logoPrims(OS_GLOBE, 243, 708.5, 26.5, [logoInk], k));
  out.push({ kind: "rect", x: u(289), y: u(709), w: u(0.8), h: u(25.5), fill: artwork("separador") });
  out.push(...logoPrims(OS_BOLIVIA, 310.5, 708.5, 26, [logoInk, artwork("rojo-fundacion")], k));
  if (d.resultsStatus === "provisional") out.push(tag("RESULTADO PROVISIONAL", 625.75, "center", artwork("etiqueta-tenue"), 11.4, 0.193));
  out.push(tag("AUSPICIA", 810.5));
  const ts = u(31) / TIGO_LOGO.height;
  out.push({ kind: "path", x: u(899), y: u(706.5), scale: ts, vw: TIGO_LOGO.width, vh: TIGO_LOGO.height, d: TIGO_LOGO.d, fill: logoInk });
  out.push(...logoPrims(MACOR, 958.5, 713, 17.5, [logoInk], k));
  return out;
}
