import type { Metadata } from "next";
import Link from "next/link";
import { AwardGroupSection } from "@/components/awards/AwardGroups";
import { ExpandAll } from "@/components/awards/ExpandAll";
import { DistanceSelector, ViewTabs } from "@/components/results/RaceNav";
import { Icon } from "@/components/ui/Icon";
import { SectionTitle } from "@/components/ui/SmileArc";
import { CATEGORIES } from "@/config/event";
import { CATEGORY_FROM_SLUG, CATEGORY_SLUG } from "@/lib/data/labels";
import { defaultRace, getAwardGroups, getRace } from "@/lib/data/results";

type SP = Promise<Record<string, string | string[] | undefined>>;

export const metadata: Metadata = {
  title: "Premiación",
  description: "Podios generales y por categoría de la Carrera Benéfica Operación Sonrisa CCS 2026.",
  alternates: { canonical: "/premiacion" },
};

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function AwardsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const race = getRace(one(sp.distancia)) ?? defaultRace();
  const g = one(sp.genero);
  const division = g === "femenino" || g === "masculino" ? g : null;
  const catRaw = CATEGORY_FROM_SLUG[one(sp.categoria) ?? ""];
  const categoryId = catRaw && race.config.categories.includes(catRaw as never) ? catRaw : null;
  const slug = race.config.slug;

  const href = (d: string | null, c: string | null) => {
    const p = new URLSearchParams({ distancia: slug });
    if (d) p.set("genero", d);
    if (c) p.set("categoria", CATEGORY_SLUG[c] ?? c);
    return `/premiacion?${p.toString()}`;
  };

  const groups = getAwardGroups(race.config.raceId).filter(
    (grp) => (!division || grp.division === division) && (!categoryId || grp.categoryId === categoryId || (grp.kind === "division" && !categoryId)),
  );
  const visible = categoryId ? groups.filter((grp) => grp.categoryId === categoryId) : groups;
  const general = visible.filter((grp) => grp.kind === "division");
  const byCategory = visible.filter((grp) => grp.kind === "category");
  const provisional = race.config.awards.status !== "confirmed";

  return (
    <>
      <div className="page-head">
        <div className="container results-head">
          <div className="results-head__row">
            <SectionTitle as="h1" className="page-head__title">
              Premiación
            </SectionTitle>
            <ViewTabs current="premiacion" raceSlug={slug} />
          </div>
          <DistanceSelector current={race.config.raceId} base="/premiacion" />
        </div>
      </div>

      <div className="container results-panel">
        {!race.stats.resultsAvailable ? (
          <div className="empty">
            <h2 className="empty__title">La premiación de {race.config.name} aún no está disponible</h2>
            <p>Se publicará junto con los resultados de esta distancia.</p>
          </div>
        ) : (
          <>
            {provisional ? (
              <p className="notice">
                <Icon name="info" size="s" />
                <span>
                  Podios calculados a partir de la clasificación oficial: los tres primeros puestos de cada grupo. Coinciden con
                  la clasificación por categorías de la planilla de cronometraje, pero la entrega de premios está pendiente de
                  confirmación por la organización. <a href="#criterios">Cómo se determinan</a>.
                </span>
              </p>
            ) : null}

            <div className="awards-toolbar">
              <nav className="pills" aria-label="Filtrar por género">
                <Link className="pill" href={href(null, categoryId)} aria-current={!division ? "page" : undefined}>
                  Todos
                </Link>
                <Link className="pill" href={href("femenino", categoryId)} aria-current={division === "femenino" ? "page" : undefined}>
                  Femenino
                </Link>
                <Link className="pill" href={href("masculino", categoryId)} aria-current={division === "masculino" ? "page" : undefined}>
                  Masculino
                </Link>
              </nav>
              <ExpandAll />
            </div>
            <nav className="pills" aria-label="Filtrar por categoría" style={{ marginBottom: "var(--space-5)" }}>
              <Link className="pill" href={href(division, null)} aria-current={!categoryId ? "page" : undefined}>
                Todas las categorías
              </Link>
              {CATEGORIES.filter((c) => race.config.categories.includes(c.id)).map((c) => (
                <Link key={c.id} className="pill" href={href(division, c.id)} aria-current={categoryId === c.id ? "page" : undefined}>
                  {c.label} <span className="visually-hidden">({c.ageLabel})</span>
                </Link>
              ))}
            </nav>

            {general.length ? (
              <section aria-labelledby="general-title" style={{ marginBottom: "var(--space-7)" }}>
                <h2 id="general-title" className="subhead">
                  Clasificación general {race.config.name}
                </h2>
                {general.map((grp) => (
                  <AwardGroupSection key={grp.groupId} group={grp} />
                ))}
              </section>
            ) : null}

            {byCategory.length ? (
              <section aria-labelledby="cat-title">
                <h2 id="cat-title" className="subhead">
                  Por categoría
                </h2>
                {byCategory.map((grp) => (
                  <AwardGroupSection key={grp.groupId} group={grp} />
                ))}
              </section>
            ) : null}

            {!general.length && !byCategory.length ? (
              <div className="empty">
                <h2 className="empty__title">No hay podios para este filtro</h2>
                <Link className="btn btn--secondary" href={href(null, null)}>
                  Ver toda la premiación
                </Link>
              </div>
            ) : null}

            <section id="criterios" className="prose" style={{ marginTop: "var(--space-8)" }} aria-labelledby="criteria-title">
              <h2 id="criteria-title" style={{ fontSize: "var(--text-xl)" }}>
                Cómo se determinan los podios
              </h2>
              <ul>
                <li>Se ordena según la clasificación oficial de la planilla de cronometraje (columna “Puesto”).</li>
                <li>
                  Cada categoría se clasifica por separado para mujeres y hombres, como en la planilla oficial: Juvenil (15 a 19
                  años), Mayores (20 a 35 años) y Master (35 años o más).
                </li>
                <li>
                  Las reglas recibidas no indican que los ganadores de la general queden excluidos de su categoría, por lo que
                  una misma persona puede figurar en ambos podios.
                </li>
                <li>Solo participan atletas identificados que completaron el recorrido.</li>
              </ul>
            </section>
          </>
        )}
      </div>
    </>
  );
}
