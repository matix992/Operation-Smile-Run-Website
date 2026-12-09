/**
 * The Instagram Story (1080 × 1920 PNG), regular or podium, as designed in
 * EXAMPLES/Historia de Instagram · participante|ganador. Units are Story
 * pixels (the references at 1×).
 *
 * The map is the organizer's drawing of the 5K route (lib/brand/artwork.ts).
 * There is no route drawing for the 1.5K: its panel shows a non-geographic
 * graphic (grid, start/finish marker and the distance), never the 5K route.
 */
import { OPS_RUN_LOGO, TIGO_LOGO } from "@/lib/brand/logos";
import { INFINITY, MACOR, ROUTE_5K } from "@/lib/brand/artwork";
import { artwork } from "@/lib/brand/tokens";
import type { ParticipantExportData } from "@/lib/exports/model";
import { badgeData, badgePrims } from "./badge";
import { BIB_RATIO, bibPrims } from "./bib";
import { fitDisplayText, textPrim, type Metrics, type Prim } from "./prims";

export const STORY = { width: 1080, height: 1920 } as const;

export type StoryInput = Pick<
  ParticipantExportData,
  | "publicDisplayName"
  | "bibNumber"
  | "bibPrinted"
  | "genderLabel"
  | "categoryLabel"
  | "distanceId"
  | "distanceLabel"
  | "distanceKmFixed"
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
  | "eventDateShort"
  | "eventLocation"
>;

const PANEL = { x: 72, y: 299.5, w: 936, h: 601, r: 28 };

/** Grid of the map panel: two line families on a 20° axis (measured from the design), panel-local. */
function gridLines(): string {
  const out: string[] = [];
  const fam = (deg: number, c0: number, step: number) => {
    const t = (deg * Math.PI) / 180;
    const nx = Math.cos(t);
    const ny = Math.sin(t);
    for (let c = c0 - step * 60; c < 1400; c += step) {
      if (c < -1400) continue;
      const px = nx * c;
      const py = ny * c;
      out.push(`M${(px - ny * 1500).toFixed(1)} ${(py + nx * 1500).toFixed(1)}L${(px + ny * 1500).toFixed(1)} ${(py - nx * 1500).toFixed(1)}`);
    }
  };
  fam(20, 56.21, 31.5);
  fam(110, -230.86, 44.69);
  return out.join("");
}

/** The map panel as one SVG document (PNG renderer). */
export function mapSvg(d: Pick<StoryInput, "distanceId" | "distanceKmFixed">): string {
  const { w, h, r } = PANEL;
  const grid = `<path d="${gridLines()}" stroke="#ffffff" stroke-opacity="0.075" stroke-width="1.1" fill="none"/>`;
  let body: string;
  if (d.distanceId === "5k") {
    body = [
      `<path d="${ROUTE_5K.green}" fill="${artwork("mapa-parque")}"/>`,
      `<path d="${ROUTE_5K.streets}" fill="${artwork("mapa-calle")}"/>`,
      grid,
      `<path d="${ROUTE_5K.casing}" fill="${artwork("noche")}"/>`,
      `<path d="${ROUTE_5K.route}" fill="${artwork("amarillo-evento")}"/>`,
      `<path d="${ROUTE_5K.start}" fill="#ffffff"/>`,
    ].join("");
  } else {
    // No official drawing of this route: a branded, non-geographic panel (grid only here).
    body = grid;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><clipPath id="p"><rect width="${w}" height="${h}" rx="${r}"/></clipPath></defs><g clip-path="url(#p)"><rect width="${w}" height="${h}" fill="${artwork("mapa")}"/>${body}</g></svg>`;
}

export function storyScene(d: StoryInput, m: Metrics): Prim[] {
  const yellow = artwork("amarillo-evento");
  const white = "#ffffff";
  const out: Prim[] = [];
  const text = (t: string, font: Parameters<typeof textPrim>[2], size: number, x: number, y: number, align: Parameters<typeof textPrim>[6], fill: string, tr = 0) => textPrim(m, t, font, size, x, y, align, fill, tr);

  out.push({ kind: "rect", x: 0, y: 0, w: STORY.width, h: STORY.height, fill: artwork("noche") });

  // Header: smile logo · ∞ Sonrisas INFINITAS
  const ls = 194.5 / OPS_RUN_LOGO.width;
  out.push({ kind: "path", x: 73.5, y: 156.5, scale: ls, vw: OPS_RUN_LOGO.width, vh: OPS_RUN_LOGO.height, d: OPS_RUN_LOGO.mark, fill: yellow });
  out.push({ kind: "path", x: 73.5, y: 156.5, scale: ls, vw: OPS_RUN_LOGO.width, vh: OPS_RUN_LOGO.height, d: OPS_RUN_LOGO.text, fill: white });
  const is = 34 / INFINITY.height;
  out.push({ kind: "path", x: 663.5, y: 188, scale: is, vw: INFINITY.width, vh: INFINITY.height, d: INFINITY.layers[0], fill: yellow });
  out.push(text("Sonrisas", "serif", 66, 1008, 199.5, "right", white));
  out.push(text("INFINITAS", "name", 43.5 / m.capHeight("name"), 1007, 253.5, "right", yellow));

  // Route panel
  out.push({ kind: "svg", x: PANEL.x, y: PANEL.y, w: PANEL.w, h: PANEL.h, svg: mapSvg(d) });
  if (d.distanceId !== "5k") {
    // Start/finish marker and the distance (no route geometry), kept left of
    // the bib (its left edge is at x ≈ 597) and centred in the free area.
    const kmText = `${d.distanceKmFixed} km`;
    const kmSize = Math.min(230, 460 / (m.width(kmText, "name", 1) * 0.98));
    const kmBase = 640 + (m.capHeight("name") * kmSize) / 2;
    out.push({
      kind: "group",
      clip: { x: PANEL.x, y: PANEL.y, w: PANEL.w, h: PANEL.h, r: PANEL.r },
      children: [
        { ...text(kmText, "name", kmSize, 104, kmBase, "left", yellow, -0.02), opacity: 0.16 },
        { kind: "path", x: PANEL.x, y: PANEL.y, scale: 1, vw: ROUTE_5K.width, vh: ROUTE_5K.height, d: ROUTE_5K.start, fill: white },
      ],
    });
  }
  out.push(text("PEP RUNNING · SALIDA / META", "sansXBold", 15.7, 240, 358.5, "left", white, 0.168));
  out.push(text(`RECORRIDO · ${d.distanceLabel}`, "sansXBold", 16.4, 969, 346, "right", yellow, 0.22));
  const loc = [d.eventLocation, d.eventDateShort, d.finishTimeFormatted ? `${d.finishTimeFormatted} llegada` : null].filter(Boolean).join(" · ");
  out.push(text(loc, "sansMedium", 19, 972, 374, "right", artwork("historia-tenue")));

  // Bib over the map, and the podium badge
  const bibW = 399;
  const bibH = bibW * BIB_RATIO;
  const bcx = 809.4;
  const bcy = 787;
  out.push({
    kind: "group",
    rotate: { deg: 6.4, cx: bcx, cy: bcy },
    children: [
      { kind: "shadow", x: bcx - bibW / 2, y: bcy - bibH / 2, w: bibW, h: bibH, r: 3, dx: 0, dy: 14, blur: 40, color: "#000000", opacity: 0.5 },
      ...bibPrims({ bib: d.bibPrinted, distance: d.distanceBib }, bcx - bibW / 2, bcy - bibH / 2, bibW, m),
    ],
  });
  if (d.podium) out.push(...badgePrims(badgeData(d.podium, d.genderLabel), 947, 547, 1.075, m));

  // ¡Lo logré! + name (one line, or two when long; the block grows upwards)
  const name = d.publicDisplayName.toLocaleUpperCase("es");
  const fit = fitDisplayText(m, name, "name", 95.5 / m.capHeight("name"), 70 / m.capHeight("name"), 936, { twoLineMax: 60 / m.capHeight("name") });
  const cap = m.capHeight("name") * fit.size;
  const gap = cap * 1.2;
  const nameTop = 1151 - cap - (fit.lines.length - 1) * gap;
  fit.lines.forEach((line, i) => out.push(text(line, "name", fit.size, 71.5, 1151 - (fit.lines.length - 1 - i) * gap, "left", yellow)));
  out.push(text("¡Lo logré!", "serif", 95.5, 72, nameTop - 33, "left", white));

  const meta = [`Dorsal ${d.bibNumber}`, d.categoryLabel].filter(Boolean).join(" · ");
  out.push(text(meta, "sans", 24.7, 73, 1207.5, "left", artwork("historia-texto")));
  if (d.resultsStatus === "provisional") out.push(text("RESULTADO PROVISIONAL", "sansXBold", 14, 1008, 1205, "right", artwork("historia-etiqueta"), 0.2));

  // Primary figures
  const label = (t: string, x: number, y: number) => text(t, "sansXBold", 16.4, x, y, "left", artwork("historia-etiqueta"), 0.233);
  const rule = (x: number, w: number, y: number): Prim => ({ kind: "rect", x, y, w, h: 2.5, fill: artwork("historia-linea") });
  const big = (t: string, cap: number, x: number, y: number, fill: string, maxW: number) => {
    let size = cap / m.capHeight("name");
    const w = m.width(t, "name", size);
    if (w > maxW) size *= maxW / w;
    return text(t, "name", size, x, y, "left", fill, -0.02);
  };
  out.push(rule(72, 375, 1250), rule(477.5, 249.5, 1250), rule(757.5, 250, 1250));
  out.push(label("TIEMPO OFICIAL", 72, 1285), label("RITMO", 478, 1285), label("DISTANCIA", 758, 1285));
  out.push(big(d.officialTimeFormatted, 104.5, 69, 1424, yellow, 395));
  const pace = big(d.paceFormatted, 74, 478, 1386.5, white, 200);
  out.push(pace, text("/km", "sansBold", 23.4, 478 + pace.width + 5, 1385, "left", artwork("historia-tenue")));
  const dist = big(d.distanceKmFixed, 74, 758, 1386.5, white, 180);
  out.push(dist, text("km", "sansBold", 23.4, 758 + dist.width + 8.5, 1385, "left", artwork("historia-tenue")));

  // Places
  out.push(rule(72, 291.5, 1470), rule(394, 291.5, 1470), rule(716, 291.5, 1470));
  const place = (title: string, rank: number | null, total: number | null, x: number) => {
    out.push(label(title, x, 1505));
    const v = big(rank != null ? `${rank}°` : "—", 54, x, 1583, white, 180);
    out.push(v);
    if (rank != null && total != null) out.push(text(`de ${total}`, "sansBold", 23, x + v.width + 11.5, 1582.5, "left", artwork("historia-tenue")));
  };
  place("GENERAL", d.overallRank, d.overallParticipantCount, 72);
  place(d.genderLabel.toLocaleUpperCase("es"), d.genderRank, d.genderParticipantCount, 394);
  place("CATEGORÍA", d.categoryRank, d.categoryParticipantCount, 716);

  // Footer
  out.push(text("#OPSRUN26 • #SONRISASINFINITAS", "sansXBold", 25, 72, 1731.5, "left", yellow, 0.115));
  const ts = 44.5 / TIGO_LOGO.height;
  out.push({ kind: "path", x: 775, y: 1700.5, scale: ts, vw: TIGO_LOGO.width, vh: TIGO_LOGO.height, d: TIGO_LOGO.d, fill: white });
  const ms = 26.5 / MACOR.height;
  out.push({ kind: "path", x: 866.5, y: 1709.5, scale: ms, vw: MACOR.width, vh: MACOR.height, d: MACOR.layers[0], fill: white });
  return out;
}
