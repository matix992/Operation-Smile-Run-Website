import { ogImage, OG_SIZE } from "@/lib/certificates/og";
import { getEntry, getProfileEntries } from "@/lib/data/results";

export const alt = "Certificado finisher · Carrera Operación Sonrisa 2026";
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return getProfileEntries().map((e) => ({ entryId: e.entryId }));
}

/** The runner's certificate layout when publication is allowed; the event card otherwise. */
export default async function Image({ params }: { params: Promise<{ entryId: string }> }) {
  return ogImage(getEntry((await params).entryId) ?? null);
}
