import type { Metadata } from "next";
import { Notices } from "@/components/layout/Notices";
import { Section } from "@/components/layout/primitives";
import { Button, DuoHeadline, ResultRow, ResultsTable } from "@/components/ops/ops";
import { Pagination } from "@/components/results/Pagination";
import { RaceCards, ViewTabs } from "@/components/results/RaceNav";
import { ResultsFilters } from "@/components/results/ResultsFilters";
import { CATEGORIES, DIVISIONS, EVENT, getRaceConfig } from "@/config/event";
import { CATEGORY_SLUG, categoryLabel, divisionLabel, divisionSlug } from "@/lib/data/labels";
import { getRace, parseResultsQuery, queryResults } from "@/lib/data/results";
import { splitPlaces, toRow } from "@/lib/data/view";

type SP = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const q = parseResultsQuery(await searchParams);
  const race = getRaceConfig(q.raceId)!;
  const parts = [race.name, q.division ? divisionLabel(q.division) : null, q.categoryId ? categoryLabel(q.categoryId) : null].filter(Boolean);
  const title = `Resultados ${parts.join(" · ")}`;
  const description = `Puestos, tiempos y ritmo de ${race.name} en la ${EVENT.campaignName}.`;
  return {
    title,
    description,
    alternates: { canonical: `/resultados?distancia=${race.slug}` },
    openGraph: { title: `${title} · ${EVENT.campaignName}`, description, url: `/resultados?distancia=${race.slug}` },
  };
}

function exportHref(q: ReturnType<typeof parseResultsQuery>) {
  const sp = new URLSearchParams({ formato: "csv", distancia: getRaceConfig(q.raceId)?.slug ?? q.raceId });
  if (q.division) sp.set("genero", divisionSlug(q.division)!);
  if (q.categoryId) sp.set("categoria", CATEGORY_SLUG[q.categoryId] ?? q.categoryId);
  if (q.q) sp.set("q", q.q);
  return `/api/exportar?${sp.toString()}`;
}

export default async function ResultsPage({ searchParams }: { searchParams: SP }) {
  const params = await searchParams;
  const q = parseResultsQuery(params);
  const race = getRace(q.raceId)!;
  const { rows, total, page, pages, from, to } = queryResults(q);
  const highlight = typeof params.resaltar === "string" ? params.resaltar : null;
  const splitPoint = q.split ? race.stats.splitPoints?.find((p) => p.id === q.split) : undefined;
  const split = splitPoint ? { id: splitPoint.id, places: splitPlaces(race.config.raceId, splitPoint.id) } : null;
  const data = rows.map((e) => toRow(e, split));
  const filtered = Boolean(q.division || q.categoryId || q.q || q.split);

  const values = {
    genero: divisionSlug(q.division) ?? "",
    categoria: q.categoryId ? CATEGORY_SLUG[q.categoryId]! : "",
    parcial: q.split ?? "",
    q: q.q,
  };
  const genders = [{ value: "", label: "Todos" }, ...DIVISIONS.map((d) => ({ value: d.slug, label: d.label }))];
  const categories = [
    { value: "", label: "Todas" },
    ...CATEGORIES.filter((c) => race.config.categories.includes(c.id)).map((c) => ({ value: CATEGORY_SLUG[c.id]!, label: `${c.label} · ${c.ageLabel.replace(" años", "")}` })),
  ];
  const splits = race.stats.splitPoints?.length
    ? [{ value: "", label: "Meta" }, ...race.stats.splitPoints.map((p) => ({ value: p.id, label: p.label }))]
    : null;

  const genderLabel = q.division ? divisionLabel(q.division) : "Damas / Varones";
  const timeLabel = splitPoint ? `Tiempo · ${splitPoint.label}` : "Tiempo oficial";
  const caption = [`Resultados ${race.config.name}`, q.division && divisionLabel(q.division), q.categoryId && categoryLabel(q.categoryId), splitPoint && `en ${splitPoint.label}`, pages > 1 && `página ${page} de ${pages}`]
    .filter(Boolean)
    .join(", ");

  return (
    <>
      <Section tight as="header" className="page-head">
        <DuoHeadline as="h1" size="lg" serif="Los" display="Resultados" />
        <p className="body-sm muted page-head__meta">
          {EVENT.campaignName} · {EVENT.dateShort} · {EVENT.city}
        </p>
        <div className="page-head__controls">
          <RaceCards current={race.config.raceId} base="/resultados" />
          <ViewTabs current="resultados" raceSlug={race.config.slug} />
        </div>
      </Section>

      <Section className="results" label={`Clasificación ${race.config.name}`}>
        {!race.stats.resultsAvailable ? (
          <div className="empty">
            <DuoHeadline as="h2" size="md" serif="Muy" display="pronto" />
            <p className="lede">
              Los resultados de {race.config.name} {race.config.subtitle} aún no están publicados. Los verás aquí apenas la organización reciba la planilla de cronometraje.
            </p>
          </div>
        ) : (
          <>
            <Notices />
            <div className="results__bar">
              <ResultsFilters key={JSON.stringify(values)} raceSlug={race.config.slug} values={values} genders={genders} categories={categories} splits={splits} />
            </div>

            {total === 0 ? (
              <div className="empty">
                <DuoHeadline as="h2" size="md" serif="Ups," display="Sin resultados" />
                <p className="lede">Revisa el nombre o prueba con tu número de dorsal.</p>
                <Button variant="secondary" href={`/resultados?distancia=${race.config.slug}`}>
                  Ver todos los resultados
                </Button>
              </div>
            ) : (
              <>
                <p className="results__count body-sm muted" role="status">
                  <span className="tnum">
                    {from}–{to} de {total}
                  </span>{" "}
                  {filtered ? "con estos filtros" : total === 1 ? "corredor" : "corredores"}
                </p>
                <div className="results__table">
                  <ResultsTable rows={data} highlightKey={highlight} genderLabel={genderLabel} timeLabel={timeLabel} caption={caption} />
                </div>
                <div className="results__rows" role="list" aria-label={caption}>
                  {data.map((r) => (
                    <div role="listitem" key={r.key}>
                      <ResultRow row={r} me={r.key === highlight} />
                    </div>
                  ))}
                </div>
                <div className="results__foot">
                  <Pagination q={q} page={page} pages={pages} />
                  <Button variant="ghost" icon="download" href={exportHref(q)} download>
                    Descargar CSV
                  </Button>
                </div>
              </>
            )}
            <p className="results__note caption muted">
              El puesto general sigue el orden oficial de la planilla de cronometraje. El tiempo oficial se mide desde la señal de salida; el tiempo chip, desde que cruzaste la línea de salida.
            </p>
          </>
        )}
      </Section>
    </>
  );
}

