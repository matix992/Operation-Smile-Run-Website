/**
 * Bib card = the official OPS RUN 26' bib with the runner's result: the
 * 1200×630 share image (Open Graph, WhatsApp) of a runner. `bibCardScene()`
 * returns absolute primitives (./prims.ts) for any page size. Proportions come from the bib artwork (1307 × 924):
 *   top band 20.5 %: distance · smile logo · Tigo
 *   body: "CERTIFICADO FINISHER", speed lines into the bib number, name, result
 *   foot band 11.5 %: #OPSRUN26 · Carrera Benéfica Cochabamba - 2026 · #OPSRUN26
 * 5K: white bands, yellow body. 1.5K: yellow bands, white body.
 * Colours are design tokens (lib/brand/tokens.ts).
 */
import { OPS_RUN_LOGO, TIGO_LOGO } from "@/lib/brand/logos";
import { color } from "@/lib/brand/tokens";
import { mix, roundRightPath, type CertFont, type Metrics, type Prim, type TextPrim } from "./prims";

export { mix, roundRightPath };
export type { CertFont, Metrics, Prim, TextPrim };

export interface BibCardData {
  /** As printed on the bib: zero-padded ("026"). */
  bib: string;
  /** "5K" | "1.5K" */
  distance: string;
  name: string;
  /** Kicker: "Certificado finisher", or with the podium ("… · 1.º General Varones"). */
  kicker: string;
  stats: { value: string; label: string }[];
  variant: "amarillo" | "blanco";
}

export function bibCardScene(d: BibCardData, W: number, H: number, m: Metrics): Prim[] {
  const yellowBody = d.variant === "amarillo";
  const amarillo = color("amarillo");
  const blanco = color("blanco");
  const ink = color("negro");
  const band = yellowBody ? blanco : amarillo;
  const body = yellowBody ? amarillo : blanco;
  const speed = yellowBody ? mix(blanco, amarillo, 0.55) : mix(amarillo, blanco, 0.55);

  const top = H * 0.205;
  const foot = H * 0.115;
  const bodyH = H - top - foot;
  const pad = W * 0.026;
  const out: Prim[] = [];

  const text = (t: string, font: CertFont, size: number, x: number, y: number, align: TextPrim["align"], trackingEm = 0): TextPrim => {
    const tracking = trackingEm * size;
    const width = m.width(t, font, size) + tracking * Math.max(0, [...t].length - 1);
    return { kind: "text", text: t, font, size, x, y, align, tracking, width, fill: ink };
  };
  const cap = (font: CertFont, size: number) => m.capHeight(font) * size;

  // Grounds
  out.push({ kind: "rect", x: 0, y: 0, w: W, h: H, fill: body });
  out.push({ kind: "rect", x: 0, y: 0, w: W, h: top, fill: band });
  out.push({ kind: "rect", x: 0, y: H - foot, w: W, h: foot, fill: band });

  // Top band: distance · logo · sponsor
  const distSize = (top * 0.62) / m.capHeight("num");
  out.push(text(d.distance, "num", distSize, pad, top / 2 + cap("num", distSize) / 2, "left"));
  const lh = top * 0.88;
  const ls = lh / OPS_RUN_LOGO.height;
  const lx = (W - OPS_RUN_LOGO.width * ls) / 2;
  for (const path of [OPS_RUN_LOGO.mark, OPS_RUN_LOGO.text]) {
    out.push({ kind: "path", x: lx, y: (top - lh) / 2, scale: ls, vw: OPS_RUN_LOGO.width, vh: OPS_RUN_LOGO.height, d: path, fill: ink });
  }
  const th = top * 0.76;
  const ts = th / TIGO_LOGO.height;
  out.push({ kind: "path", x: W - pad - TIGO_LOGO.width * ts, y: (top - th) / 2, scale: ts, vw: TIGO_LOGO.width, vh: TIGO_LOGO.height, d: TIGO_LOGO.d, fill: ink });

  // Body stack, centred: kicker · number · name · results
  const cx = W / 2;
  const kickerSize = bodyH * 0.036;
  const numCap = bodyH * 0.4;
  const numSize = numCap / m.capHeight("num");
  let nameSize = bodyH * 0.105;
  const nameText = d.name.toLocaleUpperCase("es");
  const nameMax = W * 0.84;
  const nameW = m.width(nameText, "name", nameSize);
  if (nameW > nameMax) nameSize *= nameMax / nameW;

  let valueSize = bodyH * 0.085;
  let labelSize = bodyH * 0.03;
  const colGap = W * 0.05;
  const columns = () =>
    d.stats.map((s) => {
      const v = text(s.value, "num", valueSize, 0, 0, "center");
      const l = text(s.label.toLocaleUpperCase("es"), "label", labelSize, 0, 0, "center", 0.12);
      return { v, l, w: Math.max(v.width, l.width) };
    });
  let cols = columns();
  const rowW = () => cols.reduce((s, c) => s + c.w, 0) + colGap * Math.max(0, cols.length - 1);
  if (rowW() > W * 0.88) {
    const k = (W * 0.88 - colGap * (cols.length - 1)) / (rowW() - colGap * (cols.length - 1));
    valueSize *= k;
    labelSize *= k;
    cols = columns();
  }

  const gaps = [bodyH * 0.07, bodyH * 0.075, bodyH * 0.08, bodyH * 0.04];
  const heights = [cap("label", kickerSize), numCap, cap("name", nameSize), cap("num", valueSize), cap("label", labelSize)];
  const total = heights.reduce((a, b) => a + b, 0) + gaps.reduce((a, b) => a + b, 0);
  let y = top + (bodyH - total) / 2;
  const baselines = heights.map((h, i) => {
    y += h;
    const b = y;
    y += gaps[i] ?? 0;
    return b;
  });

  out.push(text(d.kicker.toLocaleUpperCase("es"), "label", kickerSize, cx, baselines[0]!, "center", 0.16));

  // Speed lines: from the left edge into the number, as on the bib (drawn under it).
  const num = text(d.bib, "num", numSize, cx, baselines[1]!, "center", -0.01);
  const numLeft = cx - num.width / 2;
  const numTop = baselines[1]! - numCap;
  const barH = numCap * 0.13;
  for (const [at, reach] of [
    [0.31, 0.008],
    [0.61, 0],
    [0.9, -0.047],
  ] as const) {
    out.push({ kind: "rect", x: 0, y: numTop + numCap * at - barH / 2, w: numLeft + W * reach, h: barH, fill: speed, roundRight: true });
  }
  out.push(num);
  out.push(text(nameText, "name", nameSize, cx, baselines[2]!, "center"));
  let x = cx - rowW() / 2;
  for (const c of cols) {
    const mid = x + c.w / 2;
    out.push({ ...c.v, x: mid, y: baselines[3]! }, { ...c.l, x: mid, y: baselines[4]! });
    x += c.w + colGap;
  }

  // Foot band
  const tagSize = foot * 0.24;
  const tagBase = H - foot / 2 + cap("label", tagSize) / 2;
  out.push(text("#OPSRUN26", "label", tagSize, pad, tagBase, "left", 0.02));
  out.push(text("#OPSRUN26", "label", tagSize, W - pad, tagBase, "right", 0.02));
  const lineSize = foot * 0.3;
  out.push(text("Carrera Benéfica Cochabamba - 2026", "line", lineSize, cx, H - foot + foot * 0.2 + cap("line", lineSize), "center"));

  return out;
}
