import "server-only";
import { ImageResponse } from "next/og";
import { PDFDocument } from "pdf-lib";
import { EVENT, getRaceConfig, SITE } from "@/config/event";
import { entryName } from "@/lib/data/labels";
import { formatEventDate } from "@/lib/formatting/dates";
import { formatDuration, formatPace } from "@/lib/formatting/time";
import type { PublicEntry } from "@/schemas";
import { brandAssets } from "./assets";

export const CERT_W = 1754; // A4 landscape at 150 dpi
export const CERT_H = 1240;

const NAVY = "#1f2347";
const NAVY_700 = "#3b426e";
const GOLD = "#d79944";
const INK_2 = "#464a66";
const PAPER = "#fbf9f4";

/** Shrinks the name to fit one or two lines without clipping. */
export function nameFontSize(name: string): number {
  const n = name.length;
  if (n <= 18) return 128;
  if (n <= 24) return 112;
  if (n <= 30) return 96;
  if (n <= 38) return 82;
  return 68;
}

const ARC_PATH = "M1 2.5C24 17 50 21.5 66 20.5 87 19.2 106 11 119 1.5 104 9.5 86 14 66 14.6 47 15.2 25 11.6 1 2.5Z";

function Stat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
        <span style={{ fontFamily: "Fira Sans Condensed", fontWeight: 700, fontSize: 84, color: NAVY, lineHeight: 1 }}>{value}</span>
        {unit ? <span style={{ fontSize: 28, color: INK_2 }}>{unit}</span> : null}
      </div>
      <span style={{ marginTop: 14, fontSize: 22, fontWeight: 600, letterSpacing: 3, color: INK_2, textTransform: "uppercase" }}>{label}</span>
    </div>
  );
}

export async function certificatePng(e: PublicEntry): Promise<ImageResponse> {
  const { fonts, logo, partnerLogo } = await brandAssets();
  const race = getRaceConfig(e.raceId)!;
  const name = entryName(e);
  const verifyUrl = `${SITE.url.replace(/^https?:\/\//, "")}/resultados/${e.entryId}`;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: PAPER, fontFamily: "Fira Sans", position: "relative" }}>
        {/* Large smile arc anchoring the composition */}
        <svg width={CERT_W * 1.1} height={(CERT_W * 1.1 * 22) / 120} viewBox="0 0 120 22" style={{ position: "absolute", left: -CERT_W * 0.05, bottom: -150, opacity: 0.12 }}>
          <path d={ARC_PATH} fill={GOLD} />
        </svg>
        {/* Frame */}
        <div style={{ position: "absolute", left: 40, top: 40, right: 40, bottom: 40, border: `3px solid ${NAVY_700}`, display: "flex" }} />
        <div style={{ position: "absolute", left: 52, top: 52, right: 52, bottom: 52, border: `1px solid ${GOLD}`, display: "flex" }} />

        <div style={{ display: "flex", flexDirection: "column", width: "100%", padding: "110px 150px 100px", alignItems: "center" }}>
          <div style={{ display: "flex", width: "100%", justifyContent: "space-between", alignItems: "center" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} width={330} height={(330 * 261) / 739} alt="" />
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
              <span style={{ fontSize: 24, fontWeight: 600, letterSpacing: 5, color: "#8a5a14", textTransform: "uppercase" }}>Certificado de finalización</span>
              <span style={{ marginTop: 8, fontSize: 26, color: INK_2 }}>{EVENT.name}</span>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 92 }}>
            <span style={{ fontSize: 34, color: INK_2 }}>Se certifica que</span>
            <span
              style={{
                marginTop: 18,
                fontFamily: "Fira Sans Condensed",
                fontWeight: 700,
                fontSize: nameFontSize(name),
                lineHeight: 1.02,
                color: NAVY,
                textAlign: "center",
                maxWidth: 1400,
              }}
            >
              {name}
            </span>
            <svg width={300} height={55} viewBox="0 0 120 22" style={{ marginTop: 18 }}>
              <path d={ARC_PATH} fill={GOLD} />
            </svg>
            <span style={{ marginTop: 26, fontSize: 36, color: NAVY_700, textAlign: "center" }}>
              completó los {race.name} de la {EVENT.name}
            </span>
            <span style={{ marginTop: 10, fontSize: 28, color: INK_2 }}>
              {EVENT.city}, {formatEventDate(EVENT.date)}
            </span>
          </div>

          <div style={{ display: "flex", width: "100%", marginTop: 70, paddingTop: 44, borderTop: `2px solid #e6e2d9` }}>
            <Stat label="Tiempo oficial" value={formatDuration(e.officialTimeMs)} />
            <Stat label="Ritmo" value={formatPace(e.paceSecondsPerKm)} unit="min/km" />
            <Stat label="Posición general" value={String(e.overallRank ?? "—")} unit={e.overallRankPopulation ? `de ${e.overallRankPopulation}` : undefined} />
            <Stat label="Dorsal" value={e.bib} />
          </div>

          <div style={{ display: "flex", width: "100%", justifyContent: "space-between", alignItems: "flex-end", marginTop: "auto" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 20, fontWeight: 600, letterSpacing: 3, color: INK_2, textTransform: "uppercase" }}>Organiza</span>
              <span style={{ marginTop: 6, fontSize: 26, color: NAVY }}>{EVENT.organizer}</span>
              <span style={{ marginTop: 14, fontSize: 19, color: INK_2 }}>Verifica este resultado: {verifyUrl}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
              <span style={{ fontSize: 20, fontWeight: 600, letterSpacing: 3, color: INK_2, textTransform: "uppercase", marginBottom: 12 }}>A beneficio de</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={partnerLogo} width={380} height={(380 * 246) / 1200} alt="" />
            </div>
          </div>
        </div>
      </div>
    ),
    { width: CERT_W, height: CERT_H, fonts },
  );
}

/** A4 landscape PDF containing the full-resolution certificate image. */
export async function certificatePdf(e: PublicEntry): Promise<Uint8Array> {
  const png = new Uint8Array(await (await certificatePng(e)).arrayBuffer());
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Certificado — ${entryName(e)} — ${EVENT.name}`);
  pdf.setAuthor(EVENT.organizer);
  pdf.setSubject(`${getRaceConfig(e.raceId)?.name} · ${formatDuration(e.officialTimeMs)}`);
  pdf.setCreator(EVENT.name);
  pdf.setLanguage("es-BO");
  const img = await pdf.embedPng(png);
  const page = pdf.addPage([841.89, 595.28]);
  page.drawImage(img, { x: 0, y: 0, width: 841.89, height: 595.28 });
  return pdf.save();
}

export function certificateFilename(e: PublicEntry, ext: "png" | "pdf") {
  const slug = entryName(e)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `certificado-${slug}-${getRaceConfig(e.raceId)?.slug ?? e.raceId}-operacion-sonrisa-ccs-2026.${ext}`;
}
