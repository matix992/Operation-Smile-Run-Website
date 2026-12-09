/** /resultados/{id}/certificado?formato=png|pdf — the URL from pages.md; same handler as /api/certificado/{id}. */
export { GET } from "@/app/api/certificado/[entryId]/route";

// Declared here (not re-exported): Next.js reads route segment config statically.
export const runtime = "nodejs";
