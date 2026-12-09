/**
 * Podium badge of the certificate and the Story: a disc with a thin outer ring,
 * the place ("1°") and what it was won in, tilted like a sticker.
 *   1st: event yellow · 2nd: silver · 3rd: bronze (organizer brief)
 * The place is always written out, so it never depends on colour alone.
 * Only drawn for podium winners; there is no empty badge.
 * Measures are the certificate's (disc radius 70); `k` scales them.
 */
import { artwork, type ArtworkColor } from "@/lib/brand/tokens";
import { fitDisplayText, textPrim, type Metrics, type Prim } from "./prims";

export interface BadgeData {
  position: 1 | 2 | 3;
  /** Middle line: "VARONES" (general podium of the gender) or "JUVENIL VARONES" (category podium). */
  title: string;
  /** Bottom line: "PODIO GENERAL" | "PODIO CATEGORÍA". */
  caption: string;
}

const FILL: Record<1 | 2 | 3, ArtworkColor> = { 1: "podio-oro", 2: "podio-plata", 3: "podio-bronce" };

export function badgePrims(d: BadgeData, cx: number, cy: number, k: number, m: Metrics, gap = "#ffffff"): Prim[] {
  const fill = artwork(FILL[d.position]);
  const ink = artwork("tinta");
  const out: Prim[] = [
    { kind: "circle", cx, cy, r: 80 * k, fill },
    { kind: "circle", cx, cy, r: 77 * k, fill: gap },
    { kind: "circle", cx, cy, r: 70 * k, fill },
  ];

  // Text, tilted −6° about the centre (as in the designs).
  const text: Prim[] = [];
  const placeSize = (44 * k) / m.capHeight("name");
  text.push(textPrim(m, `${d.position}°`, "name", placeSize, cx - 2 * k, cy + 8.5 * k, "center", ink));
  const t = fitDisplayText(m, d.title, "sansXBold", 13.4 * k, 8 * k, 108 * k, { trackingEm: 0.14 });
  text.push(textPrim(m, t.lines.join(" "), "sansXBold", t.size, cx, cy + 25 * k, "center", ink, 0.14));
  const c = fitDisplayText(m, d.caption, "sansBold", 8.6 * k, 6 * k, 96 * k, { trackingEm: 0.22 });
  text.push(textPrim(m, c.lines.join(" "), "sansBold", c.size, cx, cy + 38 * k, "center", ink, 0.22));
  out.push({ kind: "group", rotate: { deg: -6, cx, cy }, children: text });
  return out;
}

/** Badge lines for a podium from the export model. */
export function badgeData(p: { position: 1 | 2 | 3; kind: "category" | "general"; label: string }, genderLabel: string): BadgeData {
  return p.kind === "general"
    ? { position: p.position, title: genderLabel.toLocaleUpperCase("es"), caption: "PODIO GENERAL" }
    : { position: p.position, title: p.label.toLocaleUpperCase("es"), caption: "PODIO CATEGORÍA" };
}
