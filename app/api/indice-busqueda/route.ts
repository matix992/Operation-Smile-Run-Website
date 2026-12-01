import { NextResponse } from "next/server";
import { searchIndex } from "@/lib/data/results";

/** Small static index (privacy-filtered display names only) for the autocomplete. */
export const dynamic = "force-static";

export function GET() {
  return NextResponse.json(searchIndex(), {
    headers: { "Cache-Control": "public, max-age=300, s-maxage=86400, stale-while-revalidate=604800" },
  });
}
