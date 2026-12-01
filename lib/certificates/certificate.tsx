import "server-only";
/**
 * Finisher certificate, 1200×630: the design-system Certificate layout
 * (components/docs/Certificate.md) rendered server-side. It doubles as the
 * runner page's WhatsApp/Facebook preview. Noche variant by default;
 * Amarillo for podium finishers. Colours come from tokens.json.
 */
import { ImageResponse } from "next/og";
import { PDFDocument } from "pdf-lib";
import { EVENT, getRaceConfig } from "@/config/event";
import { color } from "@/lib/brand/tokens";
import { categoryDivisionLabel, entryName } from "@/lib/data/labels";
import { formatEventDate } from "@/lib/formatting/dates";
import { formatDuration, formatPace } from "@/lib/formatting/time";
import type { PublicEntry } from "@/schemas";
import { brandAssets } from "./assets";

export const CERT_W = 1200;
export const CERT_H = 630;
/** The HTML preview is 720px wide; the PNG scales every measure by 1200/720. */
const k = CERT_W / 720;
const px = (n: number) => Math.round(n * k);

/** Shrinks long names so they stay on at most two lines inside 70% of the width. */
export function nameFontSize(name: string): number {
  const n = name.length;
  if (n <= 16) return px(52);
  if (n <= 22) return px(46);
  if (n <= 30) return px(40);
  return px(34);
}

export interface CertificateData {
  name: string;
  time: string;
  pace: string;
  distance: string;
  category?: string;
  place?: number | null;
  variant: "noche" | "amarillo";
}

export function certificateData(e: PublicEntry): CertificateData {
  const race = getRaceConfig(e.raceId)!;
  return {
    name: entryName(e),
    time: formatDuration(e.officialTimeMs),
    pace: formatPace(e.paceSecondsPerKm),
    distance: race.raceId === "1.5k" ? "1.5K Niños" : race.name,
    category: e.categoryId ? categoryDivisionLabel(e) : undefined,
    place: e.overallRank,
    variant: e.awards.length ? "amarillo" : "noche",
  };
}

/** The certificate artwork as a satori tree (flexbox only). */
export function CertificateArt(d: CertificateData) {
  const amarillo = d.variant === "amarillo";
  const ground = amarillo ? color("amarillo") : color("oliva-profundo");
  const ink = amarillo ? color("oliva-profundo") : color("crema");
  const band = amarillo ? color("amarillo-suave") : color("oliva");
  const label = { fontFamily: "Inter", fontWeight: 700, fontSize: px(11), letterSpacing: px(11) * 0.14, textTransform: "uppercase" as const };
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", position: "relative", padding: `${px(40)}px ${px(44)}px`, background: ground, color: ink, fontFamily: "Inter" }}>
      <div style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: "34%", background: band, display: "flex" }} />
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
        <span
          style={{
            ...label,
            fontSize: px(11),
            letterSpacing: px(11) * 0.12,
            padding: `${px(6)}px ${px(10)}px`,
            borderRadius: px(4),
            background: amarillo ? color("oliva-profundo") : color("amarillo"),
            color: amarillo ? color("amarillo") : color("oliva-profundo"),
          }}
        >
          {EVENT.campaignName}
        </span>
        <span
          style={{
            marginTop: px(12),
            marginBottom: px(8),
            maxWidth: "70%",
            fontFamily: "Barlow Condensed",
            fontStyle: "italic",
            fontWeight: 900,
            fontSize: nameFontSize(d.name),
            lineHeight: 0.9,
            textTransform: "uppercase",
          }}
        >
          {d.name}
        </span>
        <span style={{ fontSize: px(15), fontWeight: 500 }}>
          {[formatEventDate(EVENT.date), d.distance, d.category].filter(Boolean).join("  |  ")}
        </span>
      </div>
      <div style={{ display: "flex", gap: px(48) }}>
        {[
          { v: d.time, l: "Tiempo oficial" },
          { v: d.pace, l: "Ritmo min/km" },
          ...(d.place ? [{ v: String(d.place), l: "Puesto general" }] : []),
        ].map((n) => (
          <div key={n.l} style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontFamily: "Barlow Condensed", fontWeight: 700, fontSize: px(72), lineHeight: 0.9 }}>{n.v}</span>
            <span style={{ ...label, marginTop: px(6) }}>{n.l}</span>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div style={{ display: "flex", flexDirection: "column", fontFamily: "Instrument Serif", fontStyle: "italic", fontSize: px(22), lineHeight: 1.1 }}>
          <span>Para cada persona</span>
          <span>que cruce la meta.</span>
        </div>
        {/* TODO(organizer): replace the sponsor names with the official logo files when supplied. */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", ...label, fontSize: px(9), lineHeight: 1.6 }}>
          <span>Organiza: PEP · Operación Sonrisa</span>
          <span>Auspicia: Tigo · Macor</span>
        </div>
      </div>
    </div>
  );
}

export async function certificatePng(e: PublicEntry): Promise<ImageResponse> {
  const { fonts } = await brandAssets();
  return new ImageResponse(<CertificateArt {...certificateData(e)} />, { width: CERT_W, height: CERT_H, fonts });
}

/** PDF with the certificate image on a page of the same proportions. */
export async function certificatePdf(e: PublicEntry): Promise<Uint8Array> {
  const png = new Uint8Array(await (await certificatePng(e)).arrayBuffer());
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Certificado finisher — ${entryName(e)} — ${EVENT.campaignName}`);
  pdf.setAuthor(EVENT.campaignName);
  pdf.setSubject(`${getRaceConfig(e.raceId)?.name} · ${formatDuration(e.officialTimeMs)}`);
  pdf.setCreator(EVENT.mark);
  pdf.setLanguage("es-BO");
  const img = await pdf.embedPng(png);
  const page = pdf.addPage([CERT_W * 0.75, CERT_H * 0.75]);
  page.drawImage(img, { x: 0, y: 0, width: CERT_W * 0.75, height: CERT_H * 0.75 });
  return pdf.save();
}

export function certificateFilename(e: PublicEntry, ext: "png" | "pdf") {
  const slug = entryName(e)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `certificado-finisher-${slug}-${getRaceConfig(e.raceId)?.slug ?? e.raceId}-ops-run-26.${ext}`;
}
