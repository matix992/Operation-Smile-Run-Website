import type { NextRequest } from "next/server";
import { exportResponse } from "@/lib/exports/http";

export const runtime = "nodejs";

/**
 * GET /api/historia/{entryId}[?descargar=1][&v=fingerprint]
 * The Instagram Story (1080 × 1920 PNG, participation or podium). See lib/exports/http.ts.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ entryId: string }> }) {
  const { entryId } = await params;
  return exportResponse(req, entryId, "historia");
}
