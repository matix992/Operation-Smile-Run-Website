import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Design-system typefaces (OFL, bundled in assets/fonts) for generated
 * graphics: certificate, Open Graph images and the PDF export. Barlow
 * Condensed (display + numbers), Instrument Serif (serif italic), Inter (text).
 */
type SatoriFont = { name: string; data: ArrayBuffer; weight: 400 | 500 | 700 | 800 | 900; style: "normal" | "italic" };

const root = process.cwd();
let cache: Promise<{
  fonts: SatoriFont[];
  fontBytes: { regular: Uint8Array; semibold: Uint8Array; condensedBold: Uint8Array };
}> | null = null;

async function buf(rel: string) {
  const b = await readFile(path.join(root, rel));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
}

export function brandAssets() {
  cache ??= (async () => {
    const [black, xbold, bold, serif, reg, med, interBold] = await Promise.all([
      buf("assets/fonts/BarlowCondensed-BlackItalic.ttf"),
      buf("assets/fonts/BarlowCondensed-ExtraBoldItalic.ttf"),
      buf("assets/fonts/BarlowCondensed-Bold.ttf"),
      buf("assets/fonts/InstrumentSerif-Italic.ttf"),
      buf("assets/fonts/Inter-Regular.woff"),
      buf("assets/fonts/Inter-Medium.woff"),
      buf("assets/fonts/Inter-Bold.woff"),
    ]);
    return {
      fonts: [
        { name: "Barlow Condensed", data: black, weight: 900, style: "italic" },
        { name: "Barlow Condensed", data: xbold, weight: 800, style: "italic" },
        { name: "Barlow Condensed", data: bold, weight: 700, style: "normal" },
        { name: "Instrument Serif", data: serif, weight: 400, style: "italic" },
        { name: "Inter", data: reg, weight: 400, style: "normal" },
        { name: "Inter", data: med, weight: 500, style: "normal" },
        { name: "Inter", data: interBold, weight: 700, style: "normal" },
      ],
      fontBytes: { regular: new Uint8Array(reg), semibold: new Uint8Array(interBold), condensedBold: new Uint8Array(bold) },
    };
  })();
  return cache;
}
