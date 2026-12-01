import { ogImage, OG_SIZE } from "@/lib/certificates/og";

export const alt = "Los resultados · Carrera Operación Sonrisa 2026";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogImage(null);
}
