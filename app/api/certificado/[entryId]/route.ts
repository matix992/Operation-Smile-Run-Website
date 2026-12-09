import type { NextRequest } from "next/server";
import { exportResponse } from "@/lib/exports/http";

export const runtime = "nodejs";

/**
 * GET /api/certificado/{entryId}?formato=pdf|png[&descargar=1][&v=fingerprint]
 * The A4 landscape certificate (participation or podium): vector PDF
 * (297 × 210 mm, default) or its PNG preview. See lib/exports/http.ts.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ entryId: string }> }) {
  const { entryId } = await params;
  return exportResponse(req, entryId, "certificado");
}
