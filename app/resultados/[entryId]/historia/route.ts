/** /resultados/{id}/historia — same handler as /api/historia/{id}. */
export { GET } from "@/app/api/historia/[entryId]/route";

// Declared here (not re-exported): Next.js reads route segment config statically.
export const runtime = "nodejs";
