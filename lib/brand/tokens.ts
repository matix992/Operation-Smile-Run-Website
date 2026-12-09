/**
 * Token values for places that cannot read CSS variables: server-rendered
 * images (certificate, Open Graph), the PDF export and <meta name="theme-color">.
 * Reads design-system/tokens/tokens.json, so the design system stays the single source.
 */
import tokens from "@/design-system/tokens/tokens.json";

type ColorToken = { name: string; value: string };

const COLORS = new Map((tokens.color.tokens as ColorToken[]).map((t) => [t.name, t.value]));

export type BrandColor = "amarillo" | "amarillo-suave" | "oliva" | "oliva-profundo" | "gris" | "blanco" | "crema" | "arena" | "negro" | "rojo-sonrisa";

/** Hex value of a palette token ("oliva-profundo" -> "#292823"). */
export function color(name: BrandColor): string {
  const v = COLORS.get(name);
  if (!v || !v.startsWith("#")) throw new Error(`Token de color desconocido: ${name}`);
  return v;
}

/** "#292823" -> { r, g, b } in 0..1 (pdf-lib). */
export function rgb01(name: BrandColor): { r: number; g: number; b: number } {
  const hex = color(name).slice(1);
  const n = parseInt(hex, 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
}

type ArtworkToken = { name: string; value: string };
const ARTWORK = new Map(((tokens as unknown as { artwork: { tokens: ArtworkToken[] } }).artwork.tokens).map((t) => [t.name, t.value]));

export type ArtworkColor =
  | "amarillo-evento"
  | "tinta"
  | "logo"
  | "texto"
  | "texto-suave"
  | "texto-tenue"
  | "etiqueta"
  | "etiqueta-tenue"
  | "separador"
  | "borde"
  | "marca-agua"
  | "rojo-fundacion"
  | "noche"
  | "mapa"
  | "mapa-grilla"
  | "mapa-calle"
  | "mapa-parque"
  | "historia-texto"
  | "historia-etiqueta"
  | "historia-tenue"
  | "historia-linea"
  | "podio-oro"
  | "podio-plata"
  | "podio-bronce";

/** Fixed colours of the generated artwork (certificate, Story), from the tokens' "artwork" group. */
export function artwork(name: ArtworkColor): string {
  const v = ARTWORK.get(name);
  if (!v) throw new Error(`Color de arte desconocido: ${name}`);
  return v;
}
