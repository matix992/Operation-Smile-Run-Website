import { ogImage, OG_SIZE } from "@/lib/certificates/og";
import { getEntry, getProfileEntries } from "@/lib/data/results";

export const alt = "Resultado individual — Carrera Benéfica Operación Sonrisa CCS 2026";
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return getProfileEntries().map((e) => ({ entryId: e.entryId }));
}

/** Personalized only when allowed by the privacy policy; otherwise the generic event preview. */
export default async function Image({ params }: { params: Promise<{ entryId: string }> }) {
  return ogImage(getEntry((await params).entryId) ?? null);
}
