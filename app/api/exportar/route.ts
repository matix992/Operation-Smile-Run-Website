import { NextResponse, type NextRequest } from "next/server";
import { getRaceConfig } from "@/config/event";
import { brandAssets } from "@/lib/certificates/assets";
import { categoryLabel, divisionLabel } from "@/lib/data/labels";
import { parseResultsQuery, queryResults } from "@/lib/data/results";
import { resultsCsv, resultsPdf } from "@/lib/export/results-export";

export const runtime = "nodejs";

/** GET /api/exportar?formato=csv|pdf&distancia=5k[&genero&categoria&estado&q&orden&dir] */
export async function GET(req: NextRequest) {
  const params = Object.fromEntries(req.nextUrl.searchParams.entries());
  const q = { ...parseResultsQuery(params), page: 1, perPage: 100_000 };
  const race = getRaceConfig(q.raceId)!;
  const { rows } = queryResults(q);
  const filters = [q.division && divisionLabel(q.division), q.categoryId && categoryLabel(q.categoryId), q.q && `“${q.q}”`].filter(Boolean);
  const scopeLabel = filters.length ? `filtrado: ${filters.join(", ")} (${rows.length})` : `completo (${rows.length})`;
  const base = `resultados-${race.slug}${filters.length ? "-filtrados" : ""}-operacion-sonrisa-ccs-2026`;

  try {
    if (params.formato === "pdf") {
      const { fontBytes } = await brandAssets();
      const generatedLabel = `Generado el ${new Date().toLocaleDateString("es-BO", { timeZone: "America/La_Paz" })}`;
      const bytes = await resultsPdf(rows, { raceName: race.name, scopeLabel, fonts: fontBytes, generatedLabel });
      return new NextResponse(bytes as BodyInit, {
        headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${base}.pdf"`, "Cache-Control": "no-store" },
      });
    }
    return new NextResponse(resultsCsv(rows, race.name), {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${base}.csv"`, "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ error: "No pudimos generar la exportación. Inténtalo de nuevo." }, { status: 500 });
  }
}
