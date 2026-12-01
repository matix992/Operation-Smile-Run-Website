import { ogImage, OG_SIZE } from "@/lib/certificates/og";

export const alt = "Resultados de la Carrera Benéfica Operación Sonrisa CCS 2026";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogImage(null);
}
