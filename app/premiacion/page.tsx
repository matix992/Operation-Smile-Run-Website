import type { Metadata } from "next";
import Link from "next/link";
import { PodiumRow } from "@/components/awards/Podiums";
import { Notices } from "@/components/layout/Notices";
import { Section } from "@/components/layout/primitives";
import { DuoHeadline } from "@/components/ops/ops";
import { RaceCards, ViewTabs } from "@/components/results/RaceNav";
import { CATEGORIES, DIVISIONS, divisionFromSlug, EVENT } from "@/config/event";
import { defaultRace, getAwardGroups, getRace } from "@/lib/data/results";

type SP = Promise<Record<string, string | string[] | undefined>>;

export const metadata: Metadata = {
  title: "Premiación",
  description: `Podios generales y por categoría de la ${EVENT.campaignName}.`,
  alternates: { canonical: "/premiacion" },
  openGraph: { title: `La premiación · ${EVENT.campaignName}`, url: "/premiacion" },
};

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function AwardsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const race = getRace(one(sp.distancia)) ?? defaultRace();
  const cfg = race.config;
  const division = divisionFromSlug(one(sp.genero));
  const groups = getAwardGroups(cfg.raceId).filter((g) => !division || g.division === division);

  const blocks = [
    ...(cfg.awards.groups.includes("division") ? [{ id: "general", title: "General", ages: null as string | null, groups: groups.filter((g) => g.kind === "division") }] : []),
    ...CATEGORIES.filter((c) => cfg.categories.includes(c.id)).map((c) => ({
      id: c.id,
      title: c.label,
      ages: c.ageLabel,
      groups: groups.filter((g) => g.kind === "category" && g.categoryId === c.id),
    })),
  ].filter((b) => b.groups.length);

  const pill = (slug: string | null) => {
    const p = new URLSearchParams({ distancia: cfg.slug });
    if (slug) p.set("genero", slug);
    return `/premiacion?${p.toString()}`;
  };

  return (
    <>
      <Section tight as="header" className="page-head">
        <DuoHeadline as="h1" size="lg" serif="La" display="Premiación" />
        <p className="body-sm muted page-head__meta">
          {EVENT.campaignName} · {EVENT.dateShort} · {EVENT.city}
        </p>
        <div className="page-head__controls">
          <RaceCards current={cfg.raceId} base="/premiacion" />
          <ViewTabs current="premiacion" raceSlug={cfg.slug} />
        </div>
      </Section>

      <Section className="awards" label={`Podios ${cfg.name}`}>
        {!race.stats.resultsAvailable ? (
          <div className="empty">
            <DuoHeadline as="h2" size="md" serif="Muy" display="pronto" />
            <p className="lede">La premiación de {cfg.name} {cfg.subtitle} se publicará junto con sus resultados.</p>
          </div>
        ) : (
          <>
            <Notices awards />
            <div className="awards__bar">
              <nav className="tabs" aria-label="Damas o Varones">
                <Link href={pill(null)} aria-current={!division ? "page" : undefined} scroll={false}>
                  Todos
                </Link>
                {DIVISIONS.map((d) => (
                  <Link key={d.id} href={pill(d.slug)} aria-current={division === d.id ? "page" : undefined} scroll={false}>
                    {d.label}
                  </Link>
                ))}
              </nav>
              <a className="ops-link awards__how" href="#como-premiamos">
                ¿Cómo premiamos?
              </a>
            </div>

            {blocks.map((b) => (
              <section key={b.id} className="award-block" aria-labelledby={`b-${b.id}`}>
                <div className="award-block__head">
                  <h2 id={`b-${b.id}`} className="display-sm">
                    {b.title}
                  </h2>
                  {b.ages ? <span className="body-sm muted">{b.ages}</span> : null}
                </div>
                {b.groups.map((g) => (
                  <PodiumRow key={g.groupId} group={g} size={cfg.awards.podiumSize} title={g.label} />
                ))}
              </section>
            ))}

            <section id="como-premiamos" className="awards__rules" aria-labelledby="rules-title">
              <h2 id="rules-title" className="display-sm">
                ¿Cómo premiamos?
              </h2>
              <ul className="prose rules">
                <li>Premiamos a los {cfg.awards.podiumSize} primeros de cada grupo, Damas y Varones por separado.</li>
                {cfg.awards.groups.includes("division") ? (
                  <li>
                    Sin doble premio: si subes al podio general, no repites en tu categoría. En tu lugar sube quien llegó después.
                  </li>
                ) : null}
                <li>El orden sigue la clasificación oficial de la planilla de cronometraje.</li>
                <li>Solo cuentan corredores identificados que cruzaron la meta.</li>
                <li>La premiación es provisional hasta que la organización la confirme.</li>
              </ul>
            </section>
          </>
        )}
      </Section>
    </>
  );
}
