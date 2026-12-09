import "server-only";
/**
 * HTTP handler shared by the certificate and Story routes:
 *   GET /api/certificado/{entryId}?formato=pdf|png[&descargar=1][&v=fingerprint]
 *   GET /api/historia/{entryId}[?descargar=1][&v=fingerprint]
 * (also /resultados/{entryId}/certificado and /resultados/{entryId}/historia).
 *
 * Only the entry ID comes from the client: every value printed is read from
 * the published dataset on the server (exportFor). The response carries the
 * entry and fingerprint it was made for (X-Export-Entry, X-Export-Fingerprint),
 * so the page can check that a prepared file belongs to the runner on screen.
 * `v` is only a cache key: with the current fingerprint the file is immutable;
 * with any other value the current file is served, revalidated on every use.
 */
import { NextResponse, type NextRequest } from "next/server";
import { exportBytes, type ExportFormat } from "@/lib/certificates/certificate";
import { getEntry } from "@/lib/data/results";
import { exportFilename } from "./model";
import { exportFor } from "./server";

/** Entry IDs are `{raceId}-{suffix}` in lowercase (data/entry-ids.json); bibs redirect on the page, not here. */
const ENTRY_ID = /^[a-z0-9.]{1,8}-[a-z0-9]{1,24}$/;

const fail = (status: number, error: string, extra: Record<string, string> = {}) =>
  NextResponse.json({ error, ...extra }, { status, headers: { "Cache-Control": "no-store" } });

export async function exportResponse(req: NextRequest, entryId: string, kind: "certificado" | "historia"): Promise<NextResponse> {
  if (!ENTRY_ID.test(entryId)) return fail(400, "El identificador del resultado no es válido.");
  const q = req.nextUrl.searchParams;
  let format: ExportFormat;
  if (kind === "historia") format = "historia-png";
  else {
    const f = q.get("formato") ?? "pdf";
    if (f !== "pdf" && f !== "png") return fail(400, "Formato no válido: usa pdf o png.");
    format = f === "pdf" ? "certificado-pdf" : "certificado-png";
  }

  const e = getEntry(entryId);
  if (!e) return fail(404, "Resultado no encontrado.");
  const res = exportFor(e);
  if (!res.eligible) return fail(403, res.message, { motivo: res.reason });
  const d = res.data;

  const etag = `"${d.fingerprint}-${d.templateVersion}-${format}"`;
  const immutable = q.get("v") === d.fingerprint;
  const headers: Record<string, string> = {
    ETag: etag,
    "Cache-Control": immutable ? "public, max-age=31536000, immutable" : "public, max-age=0, must-revalidate",
    "X-Export-Entry": d.participantId,
    "X-Export-Fingerprint": d.fingerprint,
    "X-Robots-Tag": "noindex",
  };
  if (req.headers.get("if-none-match") === etag) return new NextResponse(null, { status: 304, headers });

  try {
    const body = await exportBytes(d, format);
    const ext = format === "certificado-pdf" ? "pdf" : "png";
    const download = q.get("descargar") === "1";
    return new NextResponse(body as BodyInit, {
      headers: {
        ...headers,
        "Content-Type": ext === "pdf" ? "application/pdf" : "image/png",
        "Content-Length": String(body.byteLength),
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${exportFilename(d, kind, ext)}"`,
      },
    });
  } catch (err) {
    console.error(`[export] ${format} ${d.participantId} (${d.fingerprint}) failed`, err);
    return fail(
      500,
      kind === "certificado" ? "No pudimos generar tu certificado. Inténtalo nuevamente." : "No pudimos preparar tu historia. Inténtalo nuevamente.",
    );
  }
}
