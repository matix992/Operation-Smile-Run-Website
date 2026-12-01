import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
let cache: Promise<{
  fonts: { name: string; data: ArrayBuffer; weight: 400 | 500 | 600 | 700; style: "normal" }[];
  logo: string;
  partnerLogo: string;
  fontBytes: { regular: Uint8Array; semibold: Uint8Array; condensedBold: Uint8Array };
}> | null = null;

async function buf(rel: string) {
  const b = await readFile(path.join(root, rel));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
}

/** Fonts (OFL, bundled in assets/fonts) and brand images for generated graphics. */
export function brandAssets() {
  cache ??= (async () => {
    const [reg, med, semi, bold, cSemi, cBold, logo, partner] = await Promise.all([
      buf("assets/fonts/FiraSans-Regular.ttf"),
      buf("assets/fonts/FiraSans-Medium.ttf"),
      buf("assets/fonts/FiraSans-SemiBold.ttf"),
      buf("assets/fonts/FiraSans-Bold.ttf"),
      buf("assets/fonts/FiraSansCondensed-SemiBold.ttf"),
      buf("assets/fonts/FiraSansCondensed-Bold.ttf"),
      readFile(path.join(root, "public/branding/operation-smile-ccs.png")),
      readFile(path.join(root, "public/branding/operacion-sonrisa-bolivia.png")),
    ]);
    return {
      fonts: [
        { name: "Fira Sans", data: reg, weight: 400, style: "normal" },
        { name: "Fira Sans", data: med, weight: 500, style: "normal" },
        { name: "Fira Sans", data: semi, weight: 600, style: "normal" },
        { name: "Fira Sans", data: bold, weight: 700, style: "normal" },
        { name: "Fira Sans Condensed", data: cSemi, weight: 600, style: "normal" },
        { name: "Fira Sans Condensed", data: cBold, weight: 700, style: "normal" },
      ],
      logo: `data:image/png;base64,${logo.toString("base64")}`,
      partnerLogo: `data:image/png;base64,${partner.toString("base64")}`,
      fontBytes: { regular: new Uint8Array(reg), semibold: new Uint8Array(semi), condensedBold: new Uint8Array(cBold) },
    };
  })();
  return cache;
}
