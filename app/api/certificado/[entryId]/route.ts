import { NextResponse, type NextRequest } from "next/server";
import { certificateFilename, certificatePdf, certificatePng } from "@/lib/certificates/certificate";
import { getDataset, getEntry } from "@/lib/data/results";

export const runtime = "nodejs";

/**
 * GET /api/certificado/{entryId}?formato=png|pdf[&descargar=1]
 * Generated from the published dataset on every request (and cached by
 * dataset version), so corrected results always produce corrected certificates.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ entryId: string }> }) {
  const { entryId } = await params;
  const e = getEntry(entryId);
  if (!e) return NextResponse.json({ error: "Resultado no encontrado." }, { status: 404 });
  if (!e.certificateAvailable) {
    return NextResponse.json({ error: "El certificado de este resultado no está disponible." }, { status: 403 });
  }
  const format = req.nextUrl.searchParams.get("formato") === "pdf" ? "pdf" : "png";
  const download = req.nextUrl.searchParams.get("descargar") === "1";
  const etag = `"${getDataset().version}-${e.entryId}-${format}"`;
  if (req.headers.get("if-none-match") === etag) return new NextResponse(null, { status: 304, headers: { ETag: etag } });

  try {
    const body = format === "pdf" ? await certificatePdf(e) : new Uint8Array(await (await certificatePng(e)).arrayBuffer());
    return new NextResponse(body as BodyInit, {
      headers: {
        "Content-Type": format === "pdf" ? "application/pdf" : "image/png",
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${certificateFilename(e, format)}"`,
        "Cache-Control": "public, max-age=3600, s-maxage=604800",
        ETag: etag,
      },
    });
  } catch {
    return NextResponse.json({ error: "No pudimos generar el certificado. Inténtalo de nuevo." }, { status: 500 });
  }
}
