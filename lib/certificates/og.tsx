import "server-only";
import { ImageResponse } from "next/og";
import { EVENT } from "@/config/event";
import { OPS_RUN_LOGO } from "@/lib/brand/logos";
import { color } from "@/lib/brand/tokens";
import type { PublicEntry } from "@/schemas";
import { brandAssets } from "./assets";
import { bibCardImage } from "./certificate";

export const OG_SIZE = { width: 1200, height: 630 };

/**
 * Social preview. A runner whose publication is authorized gets their
 * certificate (the bib design); everyone else (and every other page) the
 * event card: the smile logo and the "Los RESULTADOS" duo headline on Noche.
 */
export async function ogImage(e: PublicEntry | null, page?: { serif: string; display: string }): Promise<ImageResponse> {
  const { fonts } = await brandAssets();
  if (e && e.socialPreviewAllowed && e.certificateAvailable) {
    return bibCardImage(e);
  }
  const head = page ?? { serif: "Los", display: "Resultados" };
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "56px 80px 72px", background: color("oliva-profundo"), color: color("crema"), fontFamily: "Inter" }}>
        <svg width={220} height={(220 * OPS_RUN_LOGO.height) / OPS_RUN_LOGO.width} viewBox={`0 0 ${OPS_RUN_LOGO.width} ${OPS_RUN_LOGO.height}`}>
          <path d={OPS_RUN_LOGO.mark} fill={color("amarillo")} />
          <path d={OPS_RUN_LOGO.text} fill={color("blanco")} />
        </svg>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontFamily: "Instrument Serif", fontStyle: "italic", fontSize: 128, lineHeight: 0.9, marginBottom: -12 }}>{head.serif}</span>
          <span style={{ fontFamily: "Barlow Condensed", fontStyle: "italic", fontWeight: 900, fontSize: 168, lineHeight: 0.88, color: color("amarillo"), textTransform: "uppercase" }}>{head.display}</span>
        </div>
        <span style={{ fontSize: 28, fontWeight: 500 }}>
          {EVENT.campaignName} · {EVENT.dateShort} · {EVENT.city}
        </span>
      </div>
    ),
    { ...OG_SIZE, fonts },
  );
}
