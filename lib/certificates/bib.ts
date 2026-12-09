/**
 * The official OPS RUN 26' bib (dorsal), personalised: the race distance and
 * the runner's bib number. One component for the certificate and the Story
 * (and anywhere else a printed-looking bib is drawn).
 *
 * Proportions are the bib artwork's (1307 × 924) as rendered in the supplied
 * designs (EXAMPLES/), in cqw (1 % of the bib's width):
 *   top band 14.9: distance · smile logo · Tigo
 *   body 44.0: speed lines into the number (Barlow Condensed Black)
 *   foot band 11.8: #OPSRUN26 · Carrera Benéfica Cochabamba - 2026 · #OPSRUN26
 * 5K: white bands, yellow body. 1.5K: yellow bands, white body (the official
 * 1.5K bib). The number is drawn as glyph outlines, so PNG and PDF are identical,
 * and it shrinks (never distorts) to keep clear of the speed lines.
 */
import { OPS_RUN_LOGO, TIGO_LOGO } from "@/lib/brand/logos";
import { artwork } from "@/lib/brand/tokens";
import { mix, outlinePrim, textPrim, type Metrics, type Prim } from "./prims";

export const BIB_RATIO = 924 / 1307;

export interface BibData {
  /** As printed: "026", "132", "1048". */
  bib: string;
  /** "5K" | "1.5K" */
  distance: string;
}

export function bibVariant(distance: string): "amarillo" | "blanco" {
  return distance === "5K" ? "amarillo" : "blanco";
}

/** The bib at (x, y), `W` wide. Height is W × 924/1307. */
export function bibPrims(d: BibData, x: number, y: number, W: number, m: Metrics): Prim[] {
  const q = W / 100;
  const H = W * BIB_RATIO;
  const yellowBody = bibVariant(d.distance) === "amarillo";
  const amarillo = artwork("amarillo-evento");
  const blanco = "#ffffff";
  const ink = artwork("tinta");
  const band = yellowBody ? blanco : amarillo;
  const body = yellowBody ? amarillo : blanco;
  const speed = yellowBody ? mix(blanco, amarillo, 0.55) : mix(amarillo, blanco, 0.55);

  const top = 14.9 * q;
  const bodyH = 44.0 * q;
  const foot = H - top - bodyH;
  const pad = 3.6 * q;
  const out: Prim[] = [];

  // Grounds (one rounded sheet; bands as plain rects inside it)
  const r = 0.6 * q;
  out.push({ kind: "group", clip: { x, y, w: W, h: H, r }, children: [
    { kind: "rect", x, y, w: W, h: H, fill: band },
    { kind: "rect", x, y: y + top, w: W, h: bodyH, fill: body },
  ] });

  // Top band: distance · logo · sponsor
  const distCap = 8.3 * q;
  const distSize = distCap / m.capHeight("num");
  out.push(textPrim(m, d.distance, "num", distSize, x + pad, y + top / 2 + distCap / 2, "left", ink, -0.01));
  const lw = 23.3 * q;
  const ls = lw / OPS_RUN_LOGO.width;
  const lh = OPS_RUN_LOGO.height * ls;
  for (const path of [OPS_RUN_LOGO.mark, OPS_RUN_LOGO.text]) {
    out.push({ kind: "path", x: x + (W - lw) / 2, y: y + (top - lh) / 2, scale: ls, vw: OPS_RUN_LOGO.width, vh: OPS_RUN_LOGO.height, d: path, fill: ink });
  }
  const tw = 15.6 * q;
  const ts = tw / TIGO_LOGO.width;
  const th = TIGO_LOGO.height * ts;
  out.push({ kind: "path", x: x + W - pad - tw, y: y + (top - th) / 2, scale: ts, vw: TIGO_LOGO.width, vh: TIGO_LOGO.height, d: TIGO_LOGO.d, fill: ink });

  // Speed lines, from the left edge (under the number)
  const barH = 4.3 * q;
  for (const [at, len] of [
    [12.2, 21.0],
    [20.1, 16.9],
    [28.0, 12.9],
  ] as const) {
    out.push({ kind: "rect", x, y: y + top + at * q, w: len * q, h: barH, fill: speed, roundRight: true });
  }

  // Number: cap 27.1 cqw, centred; narrower if it would reach the speed lines.
  const capH = 27.1 * q;
  let size = capH / m.capHeight("bibNum");
  const maxW = (100 - 2 * 23) * q;
  const w0 = m.outlineWidth(d.bib, "bibNum", size);
  if (w0 > maxW) size *= maxW / w0;
  const nw = m.outlineWidth(d.bib, "bibNum", size);
  const cap = m.capHeight("bibNum") * size;
  const baseline = y + top + 7.0 * q + capH - (capH - cap) / 2;
  out.push(outlinePrim(m, d.bib, "bibNum", size, x + (W - nw) / 2, baseline, ink));

  // Foot band
  const tagSize = 2.9 * q;
  const tagCap = m.capHeight("sansXBold") * tagSize;
  const fy = y + top + bodyH + foot / 2 + tagCap / 2;
  out.push(textPrim(m, "#OPSRUN26", "sansXBold", tagSize, x + pad, fy, "left", ink, 0.01));
  out.push(textPrim(m, "#OPSRUN26", "sansXBold", tagSize, x + W - pad, fy, "right", ink, 0.01));
  const lineText = "Carrera Benéfica Cochabamba - 2026";
  let lineSize = 4.0 * q;
  lineSize *= (38.5 * q) / m.width(lineText, "line", lineSize);
  const lineCap = m.capHeight("line") * lineSize;
  out.push(textPrim(m, lineText, "line", lineSize, x + W / 2, y + top + bodyH + foot / 2 + lineCap / 2, "center", ink, -0.01));
  return out;
}
