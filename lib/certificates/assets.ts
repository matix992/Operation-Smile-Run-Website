import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import type { CertFont, Metrics } from "./prims";

/**
 * Typefaces of the generated graphics (OFL, bundled in assets/fonts):
 * certificate, Instagram Story, Open Graph images and the PDF export.
 *  - Barlow Condensed: bib distance (Bold), bib number (Black), names and figures (Black Italic), bib line (ExtraBold Italic)
 *  - Instrument Serif Italic: the serif titles
 *  - Montserrat: text and tracked labels of the certificate and Story (as in EXAMPLES/)
 *  - Inter: the bib card / Open Graph labels and the site's PDF export
 * Read and parsed once per server process.
 */
type SatoriFont = { name: string; data: ArrayBuffer; weight: 400 | 500 | 600 | 700 | 800 | 900; style: "normal" | "italic" };

const FILES: Record<CertFont, string> = {
  num: "BarlowCondensed-Bold.ttf",
  bibNum: "BarlowCondensed-Black.ttf",
  name: "BarlowCondensed-BlackItalic.ttf",
  line: "BarlowCondensed-ExtraBoldItalic.ttf",
  label: "Inter-Bold.woff",
  serif: "InstrumentSerif-Italic.ttf",
  sans: "Montserrat-Regular.ttf",
  sansMedium: "Montserrat-Medium.ttf",
  sansSemi: "Montserrat-SemiBold.ttf",
  sansBold: "Montserrat-Bold.ttf",
  sansXBold: "Montserrat-ExtraBold.ttf",
};

/** How satori names each face (family, weight, style). */
export const SATORI_FONT: Record<CertFont, { fontFamily: string; fontWeight: 400 | 500 | 600 | 700 | 800 | 900; fontStyle: "normal" | "italic" }> = {
  num: { fontFamily: "Barlow Condensed", fontWeight: 700, fontStyle: "normal" },
  bibNum: { fontFamily: "Barlow Condensed", fontWeight: 900, fontStyle: "normal" },
  name: { fontFamily: "Barlow Condensed", fontWeight: 900, fontStyle: "italic" },
  line: { fontFamily: "Barlow Condensed", fontWeight: 800, fontStyle: "italic" },
  label: { fontFamily: "Inter", fontWeight: 700, fontStyle: "normal" },
  serif: { fontFamily: "Instrument Serif", fontWeight: 400, fontStyle: "italic" },
  sans: { fontFamily: "Montserrat", fontWeight: 400, fontStyle: "normal" },
  sansMedium: { fontFamily: "Montserrat", fontWeight: 500, fontStyle: "normal" },
  sansSemi: { fontFamily: "Montserrat", fontWeight: 600, fontStyle: "normal" },
  sansBold: { fontFamily: "Montserrat", fontWeight: 700, fontStyle: "normal" },
  sansXBold: { fontFamily: "Montserrat", fontWeight: 800, fontStyle: "normal" },
};

const root = process.cwd();
let cache: Promise<{
  fonts: SatoriFont[];
  fontBytes: { regular: Uint8Array; semibold: Uint8Array; condensedBold: Uint8Array };
  /** Graphics fonts: bytes for pdf-lib, metrics (fontkit) for the shared layouts. */
  cert: { bytes: Record<CertFont, Uint8Array>; metrics: Metrics };
}> | null = null;

async function buf(file: string) {
  const b = await readFile(path.join(root, "assets/fonts", file));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
}

/** fontkit's Path has scale/translate at runtime; its typings omit them. */
type FkPath = { scale(x: number, y: number): FkPath; translate(x: number, y: number): FkPath; toSVG(): string };

const round = (d: string) => d.replace(/-?\d+\.\d+/g, (n) => String(Math.round(Number(n) * 100) / 100));

export function metricsOf(bytes: Record<CertFont, Uint8Array>): Metrics {
  const fonts = Object.fromEntries(Object.entries(bytes).map(([k, v]) => [k, fontkit.create(v)])) as Record<CertFont, ReturnType<typeof fontkit.create>>;
  // Same measure as pdf-lib's widthOfTextAtSize (sum of glyph advances), so PDF text is placed exactly.
  const widths = new Map<string, number>();
  return {
    width(text, font, size) {
      const key = `${font}\u0000${text}`;
      let em = widths.get(key);
      if (em == null) {
        const f = fonts[font];
        em = f.layout(text).glyphs.reduce((s, g) => s + g.advanceWidth, 0) / f.unitsPerEm;
        if (widths.size > 5000) widths.clear();
        widths.set(key, em);
      }
      return em * size;
    },
    ascent: (font) => fonts[font].ascent / fonts[font].unitsPerEm,
    descent: (font) => fonts[font].descent / fonts[font].unitsPerEm,
    capHeight: (font) => fonts[font].capHeight / fonts[font].unitsPerEm,
    outline(text, font, size) {
      const f = fonts[font];
      const s = size / f.unitsPerEm;
      // Proportional figures, as printed on the bib in EXAMPLES/.
      const run = f.layout(text);
      const top = (f.ascent / f.unitsPerEm) * size;
      let x = 0;
      let d = "";
      run.glyphs.forEach((g, i) => {
        const p = run.positions[i]!;
        d += (g.path as unknown as FkPath).scale(s, -s).translate(x + p.xOffset * s, top - p.yOffset * s).toSVG();
        x += p.xAdvance * s;
      });
      return round(d);
    },
    outlineWidth(text, font, size) {
      const f = fonts[font];
      return (f.layout(text).positions.reduce((s, p) => s + p.xAdvance, 0) / f.unitsPerEm) * size;
    },
  };
}

export function brandAssets() {
  cache ??= (async () => {
    const keys = Object.keys(FILES) as CertFont[];
    const data = await Promise.all(keys.map((k) => buf(FILES[k])));
    const byKey = Object.fromEntries(keys.map((k, i) => [k, data[i]!])) as Record<CertFont, ArrayBuffer>;
    const [interReg, interMed] = await Promise.all([buf("Inter-Regular.woff"), buf("Inter-Medium.woff")]);
    const certBytes = Object.fromEntries(keys.map((k) => [k, new Uint8Array(byKey[k])])) as Record<CertFont, Uint8Array>;
    const fonts: SatoriFont[] = keys.map((k) => ({ name: SATORI_FONT[k].fontFamily, data: byKey[k], weight: SATORI_FONT[k].fontWeight, style: SATORI_FONT[k].fontStyle }));
    fonts.push({ name: "Inter", data: interReg, weight: 400, style: "normal" }, { name: "Inter", data: interMed, weight: 500, style: "normal" });
    return {
      fonts,
      fontBytes: { regular: new Uint8Array(interReg), semibold: certBytes.label, condensedBold: certBytes.num },
      cert: { bytes: certBytes, metrics: metricsOf(certBytes) },
    };
  })();
  return cache;
}
