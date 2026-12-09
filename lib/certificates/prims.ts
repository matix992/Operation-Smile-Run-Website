/**
 * Drawing primitives shared by every generated graphic (bib card / Open Graph
 * image, A4 certificate, Instagram Story). A layout function returns absolute
 * primitives in its own units; renderers draw them:
 *  - render-satori.tsx: satori → PNG (previews, Story, share images)
 *  - render-pdf.ts: pdf-lib → vector PDF (certificate)
 * Text is placed on a baseline and measured with fontkit (assets.ts), the same
 * metrics pdf-lib uses, so the PNG and the PDF of one layout agree.
 */

/** Typefaces of the generated graphics (assets/fonts, all OFL). */
export type CertFont =
  /** Barlow Condensed Bold: the distance on the bib ("5K"). */
  | "num"
  /** Barlow Condensed Black: the bib number and the certificate watermark (drawn as outlines). */
  | "bibNum"
  /** Barlow Condensed Black Italic: names and big result figures. */
  | "name"
  /** Barlow Condensed ExtraBold Italic: the event line in the bib foot band. */
  | "line"
  /** Inter Bold: labels of the bib card (Open Graph image). */
  | "label"
  /** Instrument Serif Italic: "Certificado de participación", "¡Lo logré!", "Sonrisas". */
  | "serif"
  /** Montserrat (Regular, Medium, SemiBold, Bold, ExtraBold): text and tracked labels. */
  | "sans"
  | "sansMedium"
  | "sansSemi"
  | "sansBold"
  | "sansXBold";

/** Font metrics, in em (fontkit for both renderers, so PDF and PNG agree). */
export interface Metrics {
  width(text: string, font: CertFont, size: number): number;
  ascent(font: CertFont): number;
  descent(font: CertFont): number;
  capHeight(font: CertFont): number;
  /** Glyph outlines of `text` as an SVG path in a box from the ascender line (y = 0) to the descender line: the baseline is at y = ascent × size. */
  outline(text: string, font: CertFont, size: number): string;
  /** Advance width of `outline(text)`. */
  outlineWidth(text: string, font: CertFont, size: number): number;
}

export type Align = "left" | "center" | "right";

export type TextPrim = {
  kind: "text";
  /** Baseline. */
  y: number;
  /** Left edge, centre or right edge per `align`. */
  x: number;
  text: string;
  font: CertFont;
  size: number;
  fill: string;
  align: Align;
  /** Letter spacing in units (not em). */
  tracking: number;
  /** Measured width, tracking included. */
  width: number;
  opacity?: number;
};

export type RectPrim = {
  kind: "rect";
  x: number;
  y: number;
  w: number;
  h: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  /** Corner radius (all corners). */
  r?: number;
  /** Rounded right end only (the bib's speed lines). */
  roundRight?: boolean;
  opacity?: number;
};

export type CirclePrim = { kind: "circle"; cx: number; cy: number; r: number; fill?: string; stroke?: string; strokeWidth?: number };

/** An SVG path in a `vw × vh` box, drawn at (x, y) and scaled by `scale`. */
export type PathPrim = {
  kind: "path";
  x: number;
  y: number;
  scale: number;
  vw: number;
  vh: number;
  d: string;
  fill?: string;
  stroke?: string;
  /** In path units. */
  strokeWidth?: number;
  opacity?: number;
};

/** Soft drop shadow of a (rounded) rectangle. */
export type ShadowPrim = { kind: "shadow"; x: number; y: number; w: number; h: number; r: number; dx: number; dy: number; blur: number; color: string; opacity: number };

/** A ready SVG document (PNG renderer only; the Story map). */
export type SvgPrim = { kind: "svg"; x: number; y: number; w: number; h: number; svg: string };

export type GroupPrim = {
  kind: "group";
  /** Rotation in degrees, clockwise (CSS), about (cx, cy). */
  rotate?: { deg: number; cx: number; cy: number };
  /** Children are clipped to this rectangle. */
  clip?: { x: number; y: number; w: number; h: number; r?: number };
  children: Prim[];
};

export type Prim = TextPrim | RectPrim | CirclePrim | PathPrim | ShadowPrim | SvgPrim | GroupPrim;

// ------------------------------------------------------------------ text helpers

export function textPrim(m: Metrics, t: string, font: CertFont, size: number, x: number, y: number, align: Align, fill: string, trackingEm = 0): TextPrim {
  const tracking = trackingEm * size;
  const width = m.width(t, font, size) + tracking * Math.max(0, [...t].length - 1);
  return { kind: "text", text: t, font, size, x, y, align, tracking, width, fill };
}

/** Text as glyph outlines (tabular figures), left end of the baseline at (x, baseline). Filled, or stroked when `stroke` is given. */
export function outlinePrim(m: Metrics, t: string, font: CertFont, size: number, x: number, baseline: number, fill: string | undefined, stroke?: { color: string; width: number }): PathPrim {
  const asc = m.ascent(font) * size;
  return {
    kind: "path",
    x,
    y: baseline - asc,
    scale: 1,
    vw: Math.max(1, m.outlineWidth(t, font, size)),
    vh: (m.ascent(font) - m.descent(font)) * size,
    d: m.outline(t, font, size),
    fill,
    ...(stroke ? { stroke: stroke.color, strokeWidth: stroke.width } : {}),
  };
}

/** Left edge of a text primitive. */
export function textLeft(p: TextPrim): number {
  return p.align === "left" ? p.x : p.align === "center" ? p.x - p.width / 2 : p.x - p.width;
}

/** Font size whose cap height is `cap` units. */
export function sizeForCap(m: Metrics, font: CertFont, cap: number): number {
  return cap / m.capHeight(font);
}

export interface FitResult {
  lines: string[];
  size: number;
}

/**
 * Fits a display line (a runner's name) into `maxWidth`: keeps the design size
 * while it fits, then shrinks down to `minSize`; below that it breaks into two
 * lines at the word boundary that balances them best, at the largest size up to
 * `twoLineMax` where both fit. Never truncates: if even two lines at `minSize`
 * do not fit, the smallest size that makes the widest line fit is used.
 */
export function fitDisplayText(m: Metrics, text: string, font: CertFont, maxSize: number, minSize: number, maxWidth: number, opts: { trackingEm?: number; twoLineMax?: number } = {}): FitResult {
  const tr = opts.trackingEm ?? 0;
  const w = (t: string, s: number) => m.width(t, font, s) + tr * s * Math.max(0, [...t].length - 1);
  const one = w(text, maxSize);
  if (one <= maxWidth) return { lines: [text], size: maxSize };
  const shrunk = (maxSize * maxWidth) / one;
  if (shrunk >= minSize) return { lines: [text], size: shrunk };

  const words = text.split(" ").filter(Boolean);
  if (words.length < 2) return { lines: [text], size: shrunk };
  let best: { lines: [string, string]; widest: number } | null = null;
  for (let i = 1; i < words.length; i++) {
    const lines: [string, string] = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    const widest = Math.max(w(lines[0], 1), w(lines[1], 1));
    if (!best || widest < best.widest) best = { lines, widest };
  }
  const cap = opts.twoLineMax ?? maxSize;
  const size = Math.min(cap, maxWidth / best!.widest);
  return { lines: best!.lines, size };
}

/** A run of text in one face, for paragraphs with bold words. */
export type Run = { text: string; font: CertFont };

/**
 * Greedy word wrap of styled runs into lines of at most `maxWidth`. Returns
 * left-aligned text primitives, one per run fragment, on baselines `y`,
 * `y + leading`, …
 */
export function wrapRuns(m: Metrics, runs: Run[], size: number, x: number, y: number, maxWidth: number, leading: number, fill: string, fills: Partial<Record<CertFont, string>> = {}): { prims: TextPrim[]; lines: number } {
  type Word = { text: string; font: CertFont; space: boolean };
  const words: Word[] = [];
  for (const r of runs) {
    const parts = r.text.split(/(\s+)/);
    for (const p of parts) {
      if (!p) continue;
      if (/^\s+$/.test(p)) words.push({ text: " ", font: r.font, space: true });
      else words.push({ text: p, font: r.font, space: false });
    }
  }
  const lines: Word[][] = [[]];
  let lineW = 0;
  for (const wd of words) {
    const ww = m.width(wd.text, wd.font, size);
    const cur = lines[lines.length - 1]!;
    if (wd.space) {
      if (cur.length) {
        cur.push(wd);
        lineW += ww;
      }
      continue;
    }
    if (lineW + ww > maxWidth && cur.some((c) => !c.space)) {
      while (cur.length && cur[cur.length - 1]!.space) cur.pop();
      lines.push([wd]);
      lineW = ww;
    } else {
      cur.push(wd);
      lineW += ww;
    }
  }
  const prims: TextPrim[] = [];
  lines.forEach((line, i) => {
    let cx = x;
    // Merge consecutive words of the same face into one primitive.
    let buf = "";
    let font: CertFont | null = null;
    const flush = () => {
      if (!buf || !font) return;
      const p = textPrim(m, buf, font, size, cx, y + i * leading, "left", fills[font] ?? fill);
      prims.push(p);
      cx += p.width;
      buf = "";
    };
    for (const wd of line) {
      if (font !== wd.font) {
        flush();
        font = wd.font;
      }
      buf += wd.text;
    }
    flush();
  });
  return { prims, lines: lines.length };
}

const hex = (n: number) => Math.round(n).toString(16).padStart(2, "0");
/** `a` at `t` over `b` (both "#rrggbb"): a semi-transparent colour as a solid one. */
export function mix(a: string, b: string, t: number): string {
  const p = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16);
  return "#" + [0, 1, 2].map((i) => hex(p(a, i) * t + p(b, i) * (1 - t))).join("");
}

/** SVG path of a bar with a rounded right end (pdf-lib draws rects without per-corner radii). */
export function roundRightPath(w: number, h: number): string {
  const r = Math.min(h / 2, w);
  const k = 0.5523 * r;
  const a = w - r;
  return `M0 0L${a} 0C${a + k} 0 ${w} ${r - k} ${w} ${r}C${w} ${r + k} ${a + k} ${h} ${a} ${h}L0 ${h}Z`;
}

/** SVG path of a rounded rectangle at the origin. */
export function roundRectPath(w: number, h: number, r: number): string {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  if (rr === 0) return `M0 0H${w}V${h}H0Z`;
  const k = 0.5523 * rr;
  return [
    `M${rr} 0`,
    `H${w - rr}`,
    `C${w - rr + k} 0 ${w} ${rr - k} ${w} ${rr}`,
    `V${h - rr}`,
    `C${w} ${h - rr + k} ${w - rr + k} ${h} ${w - rr} ${h}`,
    `H${rr}`,
    `C${rr - k} ${h} 0 ${h - rr + k} 0 ${h - rr}`,
    `V${rr}`,
    `C0 ${rr - k} ${rr - k} 0 ${rr} 0Z`,
  ].join("");
}

/** SVG path of a circle centred in a 2r × 2r box. */
export function circlePath(r: number): string {
  const k = 0.5523 * r;
  return `M${r} 0C${r + k} 0 ${2 * r} ${r - k} ${2 * r} ${r}C${2 * r} ${r + k} ${r + k} ${2 * r} ${r} ${2 * r}C${r - k} ${2 * r} 0 ${r + k} 0 ${r}C0 ${r - k} ${r - k} 0 ${r} 0Z`;
}

/** Every text string of a scene, depth-first (tests: no "undefined", no example data). */
export function sceneText(prims: Prim[]): string[] {
  return prims.flatMap((p) => (p.kind === "text" ? [p.text] : p.kind === "group" ? sceneText(p.children) : []));
}
