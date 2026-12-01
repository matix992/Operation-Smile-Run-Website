import "server-only";
import { ImageResponse } from "next/og";
import { EVENT, getRaceConfig } from "@/config/event";
import { entryName } from "@/lib/data/labels";
import { formatEventDate } from "@/lib/formatting/dates";
import { formatDuration } from "@/lib/formatting/time";
import type { PublicEntry } from "@/schemas";
import { brandAssets } from "./assets";

export const OG_SIZE = { width: 1200, height: 630 };
const ARC = "M1 2.5C24 17 50 21.5 66 20.5 87 19.2 106 11 119 1.5 104 9.5 86 14 66 14.6 47 15.2 25 11.6 1 2.5Z";

/** Social preview. Personalized only for entries whose publication is authorized. */
export async function ogImage(e: PublicEntry | null): Promise<ImageResponse> {
  const { fonts, logo } = await brandAssets();
  const personal = e && e.socialPreviewAllowed && e.officialTimeMs != null;
  const race = e ? getRaceConfig(e.raceId) : null;
  const name = personal ? entryName(e!) : null;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#fbf9f4", padding: "56px 72px", fontFamily: "Fira Sans", position: "relative" }}>
        <svg width={1400} height={256} viewBox="0 0 120 22" style={{ position: "absolute", left: -100, bottom: -60, opacity: 0.22 }}>
          <path d={ARC} fill="#d79944" />
        </svg>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} width={250} height={(250 * 261) / 739} alt="" />
          <span style={{ fontSize: 24, color: "#464a66" }}>
            {EVENT.city} · {formatEventDate(EVENT.date)}
          </span>
        </div>
        {personal ? (
          <div style={{ display: "flex", flexDirection: "column", marginTop: 64 }}>
            <span style={{ fontSize: 28, fontWeight: 600, letterSpacing: 3, color: "#8a5a14", textTransform: "uppercase" }}>
              {race?.name} · {EVENT.name}
            </span>
            <span style={{ marginTop: 14, fontFamily: "Fira Sans Condensed", fontWeight: 700, fontSize: name!.length > 26 ? 64 : 80, color: "#1f2347", lineHeight: 1.02 }}>{name}</span>
            <div style={{ display: "flex", alignItems: "baseline", gap: 28, marginTop: 28 }}>
              <span style={{ fontFamily: "Fira Sans Condensed", fontWeight: 700, fontSize: 120, color: "#1f2347", lineHeight: 1 }}>{formatDuration(e!.officialTimeMs)}</span>
              <span style={{ fontSize: 32, color: "#464a66" }}>
                Puesto {e!.overallRank} de {e!.overallRankPopulation}
              </span>
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", marginTop: 80 }}>
            <span style={{ fontSize: 30, fontWeight: 600, letterSpacing: 3, color: "#8a5a14", textTransform: "uppercase" }}>Resultados</span>
            <span style={{ marginTop: 14, fontFamily: "Fira Sans Condensed", fontWeight: 700, fontSize: 84, color: "#1f2347", lineHeight: 1.02, maxWidth: 1000 }}>{EVENT.name}</span>
            <span style={{ marginTop: 24, fontSize: 32, color: "#464a66" }}>Cada kilómetro, una sonrisa.</span>
          </div>
        )}
      </div>
    ),
    { ...OG_SIZE, fonts },
  );
}
