import "server-only";
/**
 * Draws primitives (./prims.ts) on a pdf-lib page, fully vector: real text in
 * subset fonts, logos and outlined numbers as paths. Scene units are PDF points
 * with the origin at the top-left (the renderer flips y).
 */
import fontkit from "@pdf-lib/fontkit";
import {
  clip,
  concatTransformationMatrix,
  endPath,
  popGraphicsState,
  pushGraphicsState,
  rectangle,
  rgb,
  setCharacterSpacing,
  type PDFDocument,
  type PDFFont,
  type PDFPage,
} from "pdf-lib";
import { roundRectPath, roundRightPath, textLeft, type CertFont, type Prim } from "./prims";

export const pdfColor = (hex: string) => rgb(parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255);

function usedFonts(prims: Prim[], out = new Set<CertFont>()): Set<CertFont> {
  for (const p of prims) {
    if (p.kind === "text") out.add(p.font);
    else if (p.kind === "group") usedFonts(p.children, out);
  }
  return out;
}

/** Embeds (subset) the fonts a scene uses. */
export async function embedSceneFonts(pdf: PDFDocument, prims: Prim[], bytes: Record<CertFont, Uint8Array>): Promise<Record<CertFont, PDFFont>> {
  pdf.registerFontkit(fontkit);
  const used = [...usedFonts(prims)];
  return Object.fromEntries(await Promise.all(used.map(async (f) => [f, await pdf.embedFont(bytes[f], { subset: true })] as const))) as Record<CertFont, PDFFont>;
}

export function drawPrims(page: PDFPage, prims: Prim[], fonts: Record<CertFont, PDFFont>) {
  const H = page.getHeight();
  for (const p of prims) {
    switch (p.kind) {
      case "rect": {
        const fill = p.fill ? pdfColor(p.fill) : undefined;
        const border = p.stroke ? { borderColor: pdfColor(p.stroke), borderWidth: p.strokeWidth ?? 1 } : {};
        if (p.roundRight) page.drawSvgPath(roundRightPath(p.w, p.h), { x: p.x, y: H - p.y, color: fill, opacity: p.opacity, ...border });
        else if (p.r) page.drawSvgPath(roundRectPath(p.w, p.h, p.r), { x: p.x, y: H - p.y, color: fill, opacity: p.opacity, borderOpacity: p.opacity, ...border });
        else page.drawRectangle({ x: p.x, y: H - p.y - p.h, width: p.w, height: p.h, color: fill, opacity: p.opacity, ...border });
        break;
      }
      case "circle":
        page.drawEllipse({
          x: p.cx,
          y: H - p.cy,
          xScale: p.r,
          yScale: p.r,
          color: p.fill ? pdfColor(p.fill) : undefined,
          ...(p.stroke ? { borderColor: pdfColor(p.stroke), borderWidth: p.strokeWidth ?? 1 } : {}),
        });
        break;
      case "path":
        page.drawSvgPath(p.d, {
          x: p.x,
          y: H - p.y,
          scale: p.scale,
          color: p.fill ? pdfColor(p.fill) : undefined,
          opacity: p.opacity,
          ...(p.stroke ? { borderColor: pdfColor(p.stroke), borderWidth: p.strokeWidth ?? 1, borderOpacity: p.opacity, borderLineCap: 1 } : {}),
        });
        break;
      case "shadow": {
        // A soft shadow as stacked translucent rounded rectangles (PDF has no blur).
        const steps = 10;
        for (let i = steps; i >= 1; i--) {
          const grow = (p.blur / 2) * (i / steps);
          page.drawSvgPath(roundRectPath(p.w + grow * 2, p.h + grow * 2, p.r + grow), {
            x: p.x + p.dx - grow,
            y: H - (p.y + p.dy - grow),
            color: pdfColor(p.color),
            opacity: (p.opacity / steps) * 1.15,
          });
        }
        break;
      }
      case "text": {
        if (p.tracking) page.pushOperators(setCharacterSpacing(p.tracking));
        page.drawText(p.text, { x: textLeft(p), y: H - p.y, size: p.size, font: fonts[p.font], color: pdfColor(p.fill), opacity: p.opacity });
        if (p.tracking) page.pushOperators(setCharacterSpacing(0));
        break;
      }
      case "group": {
        page.pushOperators(pushGraphicsState());
        if (p.clip) page.pushOperators(rectangle(p.clip.x, H - p.clip.y - p.clip.h, p.clip.w, p.clip.h), clip(), endPath());
        if (p.rotate) {
          // Clockwise on screen (y down) is counter-clockwise in PDF space (y up).
          const t = (-p.rotate.deg * Math.PI) / 180;
          const cos = Math.cos(t);
          const sin = Math.sin(t);
          const cx = p.rotate.cx;
          const cy = H - p.rotate.cy;
          page.pushOperators(concatTransformationMatrix(cos, sin, -sin, cos, cx - cos * cx + sin * cy, cy - sin * cx - cos * cy));
        }
        drawPrims(page, p.children, fonts);
        page.pushOperators(popGraphicsState());
        break;
      }
      case "svg":
        throw new Error("Las imágenes SVG solo se dibujan en PNG.");
    }
  }
}
