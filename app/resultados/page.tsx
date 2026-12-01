import type { Metadata } from "next";
import Link from "next/link";
import { DistanceSelector, ViewTabs } from "@/components/results/RaceNav";
import { ResultsFilters, type FilterOption } from "@/components/results/ResultsFilters";
import { ResultsList, ResultsTable } from "@/components/results/ResultsList";
import { Pagination } from "@/components/results/Pagination";
import { ExportMenu } from "@/components/results/ExportMenu";
import { ProvisionalNotice } from "@/components/ui/ProvisionalNotice";
import { SectionTitle } from "@/components/ui/SmileArc";
import { Icon } from "@/components/ui/Icon";
import { CATEGORIES, getRaceConfig } from "@/config/event";
import { CATEGORY_SLUG, STATUS_LABEL, categoryLabel, divisionLabel } from "@/lib/data/labels";
import { facetCounts, getEntries, getRace, parseResultsQuery, queryResults, resultsHref } from "@/lib/data/results";
import type { ResultStatus } from "@/schemas";

type SP = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const q = parseResultsQuery(await searchParams);
  const race = getRaceConfig(q.raceId)!;
  const parts = [race.name, q.division ? divisionLabel(q.division) : null, q.categoryId ? categoryLabel(q.categoryId) : null].filter(Boolean);
  return {
    title: `Resultados ${parts.join(" · ")}`,
    description: `Clasificación completa de ${race.name}: posiciones, tiempos, ritmo y categorías.`,
    alternates: { canonical: `/resultados?distancia=${race.slug}` },
  };
}

export default async function ResultsPage({ searchParams }: { searchParams: SP }) {
  const q = parseResultsQuery(await searchParams);
  const race = getRace(q.raceId)!;
  const { rows, total, page, pages, from, to } = queryResults(q);
  const facets = facetCounts(q);
  const all = getEntries(q.raceId);
  const showChip = race.stats.hasChipTimes;
  const statusesPresent = [...new Set(all.map((e) => e.status))];
  const filtered = Boolean(q.division || q.categoryId || q.status || q.q);
  const resetHref = `/resultados?distancia=${race.config.slug}`;

  const divisions: FilterOption[] = [
    { value: "", label: "Todos", count: facets.division.all },
    { value: "femenino", label: "Femenino", count: facets.division.femenino },
    { value: "masculino", label: "Masculino", count: facets.division.masculino },
  ];
  const categories: FilterOption[] = [
    { value: "", label: "Todas", count: facets.category.all },
    ...CATEGORIES.filter((c) => race.config.categories.includes(c.id)).map((c) => ({
      value: CATEGORY_SLUG[c.id]!,
      label: `${c.label} (${c.ageLabel})`,
      count: facets.category[c.id],
    })),
  ];
  const statuses: FilterOption[] = [
    { value: "", label: "Todos" },
    ...statusesPresent.map((s) => ({ value: s, label: STATUS_LABEL[s as ResultStatus], count: facets.statuses.get(s) ?? 0 })),
  ];

  const chips: { label: string; href: string }[] = [];
  if (q.division) chips.push({ label: divisionLabel(q.division), href: resultsHref({ ...q, division: null, page: 1 }) });
  if (q.categoryId) chips.push({ label: categoryLabel(q.categoryId), href: resultsHref({ ...q, categoryId: null, page: 1 }) });
  if (q.status) chips.push({ label: STATUS_LABEL[q.status as ResultStatus], href: resultsHref({ ...q, status: null, page: 1 }) });
  if (q.q) chips.push({ label: `“${q.q}”`, href: resultsHref({ ...q, q: "", page: 1 }) });

  const caption = `Resultados ${race.config.name}${chips.length ? " filtrados por " + chips.map((c) => c.label).join(", ") : ""}, página ${page} de ${pages}`;

  return (
    <>
      <div className="page-head">
        <div className="container results-head">
          <div className="results-head__row">
            <SectionTitle as="h1" className="page-head__title">
              Resultados
            </SectionTitle>
            <ViewTabs current="resultados" raceSlug={race.config.slug} />
          </div>
          <DistanceSelector current={race.config.raceId} base="/resultados" />
        </div>
      </div>
      <ProvisionalNotice />

      <div className="container results-panel">
        {!race.stats.resultsAvailable ? (
          <div className="empty">
            <h2 className="empty__title">Los resultados de {race.config.name} aún no han sido publicados</h2>
            <p>Cuando la organización reciba la planilla de cronometraje, los resultados aparecerán aquí.</p>
          </div>
        ) : (
          <>
            <ResultsFilters
              raceSlug={race.config.slug}
              values={{
                genero: q.division ?? "",
                categoria: q.categoryId ? CATEGORY_SLUG[q.categoryId]! : "",
                estado: q.status ?? "",
                q: q.q,
                orden: q.sort !== "puesto" ? q.sort : "",
                dir: q.dir === "desc" ? "desc" : "",
                por: q.perPage !== 50 ? String(q.perPage) : "",
              }}
              divisions={divisions}
              categories={categories}
              statuses={statuses}
              resetHref={resetHref}
              hasActive={filtered}
            />

            <div className="results-bar">
              <div className="active-filters">
                <p className="results-count tnum" role="status" aria-live="polite">
                  {total ? `${from}–${to} de ${total} ${total === 1 ? "resultado" : "resultados"}` : "Sin resultados"}
                </p>
                {chips.map((c) => (
                  <Link key={c.label} href={c.href} className="chip" scroll={false} aria-label={`Quitar filtro ${c.label}`}>
                    {c.label} <Icon name="x" size="s" />
                  </Link>
                ))}
              </div>
              <ExportMenu q={q} filtered={filtered} filteredCount={total} totalCount={all.length} />
            </div>

            {total === 0 ? (
              <div className="empty">
                <h2 className="empty__title">No se encontraron resultados</h2>
                <p>No encontramos atletas que coincidan con tu búsqueda. Intenta con otro nombre o número de dorsal.</p>
                <Link href={resetHref} className="btn btn--secondary">
                  Ver todos los resultados de {race.config.name}
                </Link>
              </div>
            ) : (
              <>
                <ResultsTable rows={rows} q={q} showChip={showChip} showStatus={statusesPresent.length > 1} caption={caption} />
                <ResultsList rows={rows} label={caption} />
                <Pagination q={q} page={page} pages={pages} total={total} />
              </>
            )}
            <p className="results-note">
              La posición general reproduce el orden oficial de la planilla de cronometraje. El tiempo oficial es el tiempo
              general (desde la señal de salida); el tiempo chip se mide desde que cada atleta cruzó la línea de salida.
              Ordenar por una columna no cambia las posiciones.
            </p>
          </>
        )}
      </div>
    </>
  );
}
