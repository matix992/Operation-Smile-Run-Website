import "server-only";
import { ImageResponse } from "next/og";
import { EVENT } from "@/config/event";
import { color } from "@/lib/brand/tokens";
import type { PublicEntry } from "@/schemas";
import { brandAssets } from "./assets";
import { CertificateArt, certificateData } from "./certificate";

export const OG_SIZE = { width: 1200, height: 630 };

/**
 * Social preview. A runner whose publication is authorized gets their
 * certificate layout; everyone else (and every other page) the event card:
 * the "Los RESULTADOS" duo headline on Noche.
 */
export async function ogImage(e: PublicEntry | null, page?: { serif: string; display: string }): Promise<ImageResponse> {
  const { fonts } = await brandAssets();
  if (e && e.socialPreviewAllowed && e.certificateAvailable) {
    return new ImageResponse(<CertificateArt {...certificateData(e)} />, { ...OG_SIZE, fonts });
  }
  const head = page ?? { serif: "Los", display: "Resultados" };
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "72px 80px", background: color("oliva-profundo"), color: color("crema"), fontFamily: "Inter" }}>
        <span style={{ fontFamily: "Barlow Condensed", fontStyle: "italic", fontWeight: 900, fontSize: 40, color: color("amarillo"), textTransform: "uppercase" }}>{EVENT.mark}</span>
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
