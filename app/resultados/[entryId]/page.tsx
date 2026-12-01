import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ShareActions } from "@/components/athletes/ShareActions";
import { Notices } from "@/components/layout/Notices";
import { Section } from "@/components/layout/primitives";
import { Icon } from "@/components/ops/Icon";
import { SearchBox } from "@/components/ops/SearchBox";
import { Bib, Button, Chip, DuoHeadline, RankBox, SplitsTable, StatusChip, type SplitRow } from "@/components/ops/ops";
import { EVENT, getRaceConfig, SITE } from "@/config/event";
import { bibDisplay, categoryLabel, divisionLabel, entryName } from "@/lib/data/labels";
import { finishClock, getEntriesByBib, getEntry, getProfileEntries, getRace, pageOf, resultsHref } from "@/lib/data/results";
import { rowStatus } from "@/lib/data/view";
import { formatClock } from "@/lib/formatting/dates";
import { formatDuration, formatPace, isoDuration } from "@/lib/formatting/time";
import type { PublicEntry } from "@/schemas";

// Runner pages are prerendered; other values are tried as a bib (/resultados/137) and redirected.
export const dynamicParams = true;

export function generateStaticParams() {
  return getProfileEntries().map((e) => ({ entryId: e.entryId }));
}

type Props = { params: Promise<{ entryId: string }> };

function resolve(param: string): PublicEntry | undefined {
  const e = getEntry(param);
  if (e?.profileAvailable) return e;
  if (/^#?\d+$/.test(param)) {
    const hits = getEntriesByBib(param);
    if (hits.length === 1) redirect(`/resultados/${hits[0]!.entryId}`);
    if (hits.length > 1) redirect(`/resultados?q=${encodeURIComponent(param)}`);
  }
  return undefined;
}

const km = (m: number) => `${(m / 1000).toLocaleString("es-BO")} km`;

/** "1° Damas", "1° Mayor" from the award group id ("5k:general:femenino", "5k:mayor:femenino"). */
function awardChip(a: PublicEntry["awards"][number]): string {
  const [, group, division] = a.groupId.split(":");
  return `${a.position}° ${group === "general" ? divisionLabel(division) : categoryLabel(group)}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = resolve(decodeURIComponent((await params).entryId));
  if (!e) return { title: "Corredor no encontrado", robots: { index: false } };
  const race = getRaceConfig(e.raceId)!;
  const name = entryName(e);
  const finished = rowStatus(e) === "OK";
  const description = finished
    ? `${name} cruzó la meta de ${race.name} en ${formatDuration(e.officialTimeMs)}. Puesto general ${e.overallRank} de ${e.overallRankPopulation}.`
    : `Resultado de ${name} en ${race.name}, ${EVENT.campaignName}.`;
  return {
    title: `${name} · ${race.name}`,
    description,
    alternates: { canonical: `/resultados/${e.entryId}` },
    robots: e.indexable ? undefined : { index: false, follow: true },
    openGraph: {
      title: finished ? `${name} · ${race.name} en ${formatDuration(e.officialTimeMs)}` : `${name} · ${race.name}`,
      description,
      url: `/resultados/${e.entryId}`,
    },
  };
}

export default async function RunnerPage({ params }: Props) {
  const e = resolve(decodeURIComponent((await params).entryId));
  if (!e) notFound();
  const race = getRace(e.raceId)!;
  const cfg = race.config;
  const name = entryName(e);
  const status = rowStatus(e);
  const finished = status === "OK";
  const restricted = e.visibility === "restricted";
  const url = `${SITE.url}/resultados/${e.entryId}`;
  const crossed = finishClock(e);
  const distance = cfg.raceId === "1.5k" ? "1.5K" : cfg.name;

  const highlight = (filter: Parameters<typeof pageOf>[1]) =>
    `${resultsHref({ raceId: e.raceId, ...filter, page: pageOf(e, filter) })}&resaltar=${e.entryId}#e-${e.entryId}`;

  const serif = finished ? "¡Lo lograste!" : status === "DNF" ? "Gracias por correr," : "Tu resultado,";
  const share = finished
    ? `¡Crucé la meta de la ${EVENT.campaignName}! ${cfg.name} en ${formatDuration(e.officialTimeMs)}. Corrimos por más sonrisas.`
    : `Corrí la ${EVENT.campaignName} por más sonrisas.`;

  const points = race.stats.splitPoints ?? [];
  const splitRows: SplitRow[] = e.splits?.length
    ? [
        ...points.map((p) => {
          const s = e.splits!.find((x) => x.id === p.id);
          return {
            name: p.label,
            distance: km(p.distanceMeters),
            clock: formatClock(s?.clock ?? null),
            pace: s?.elapsedMs ? formatPace(s.elapsedMs / 1000 / (p.distanceMeters / 1000)) : null,
            place: s?.rank ?? null,
            time: s?.elapsedMs ? formatDuration(s.elapsedMs) : null,
          };
        }),
        ...(finished ? [{
          name: "Meta",
          distance: km(cfg.distanceMeters),
          clock: crossed,
          pace: finished ? formatPace(e.paceSecondsPerKm) : null,
          place: e.overallRank,
          time: finished ? formatDuration(e.officialTimeMs) : null,
          finish: true,
        }] : []),
      ]
    : [];

  return (
    <>
      <Section className="runner" labelledBy="runner-title">
        <div className="runner__top">
          <Link href={resultsHref({ raceId: e.raceId })} className="back-link">
            <Icon name="back" /> Resultados
          </Link>
          <SearchBox className="runner__search" placeholder="Busca otro corredor" />
        </div>

        <div className="runner__hero">
          <div className="runner__head">
            <DuoHeadline as="h1" size="lg" serif={serif} display={name} id="runner-title" />
            <p className="runner__meta body-sm muted">
              <span className="tnum">Dorsal {e.bib}</span>
              <span aria-hidden="true">·</span>
              <span>{cfg.name}</span>
              {e.categoryId ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {categoryLabel(e.categoryId)}
                    {e.division ? ` ${divisionLabel(e.division)}` : ""}
                  </span>
                </>
              ) : null}
            </p>
            {e.awards.length ? (
              <ul className="runner__chips" aria-label="Podios">
                {e.awards.map((a) => (
                  <li key={a.groupId}>
                    <Chip tone="outline">{awardChip(a)}</Chip>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <div className="runner__bib">
            <Bib number={bibDisplay(e.bib)} distance={distance} float tilt={-6} />
          </div>
        </div>

        <Notices awards={e.awards.length > 0} />

        <div className="finish">
          <div className="finish__main">
            <span className="ops-label ops-muted">{finished ? "Tiempo oficial" : "Estado"}</span>
            {finished ? (
              <p className="num-hero finish__time">
                <time dateTime={isoDuration(e.officialTimeMs)}>{formatDuration(e.officialTimeMs)}</time>
              </p>
            ) : (
              <p className="finish__status">
                <StatusChip status={status} />
              </p>
            )}
            <p className="finish__line body-sm">
              {finished ? <Chip tone="neutral">Finalizó</Chip> : null}
              {finished && crossed ? <span>Cruzaste la meta a las {crossed}</span> : null}
              {!finished && status === "DNF" ? <span>Llegar hasta aquí también cuenta. Te esperamos en la próxima.</span> : null}
            </p>
          </div>
          <dl className="finish__facts">
            {finished && race.stats.hasChipTimes ? (
              <div>
                <dt className="ops-label ops-muted">Tiempo chip</dt>
                <dd className="num-md">{e.chipTimeMs != null ? formatDuration(e.chipTimeMs) : <span className="body-sm">{e.chipTimeNote ?? "—"}</span>}</dd>
              </div>
            ) : null}
            {finished ? (
              <div>
                <dt className="ops-label ops-muted">Ritmo</dt>
                <dd className="num-md">
                  {formatPace(e.paceSecondsPerKm)} <span className="body-sm muted">min/km</span>
                </dd>
              </div>
            ) : null}
            <div>
              <dt className="ops-label ops-muted">Distancia</dt>
              <dd className="num-md">{km(cfg.distanceMeters)}</dd>
            </div>
          </dl>
        </div>

        {finished ? (
          <ul className="ranks" aria-label="Tus puestos">
            <li>
              <RankBox label="Puesto general" place={e.overallRank} total={e.overallRankPopulation} href={highlight({})} />
            </li>
            {e.division ? (
              <li>
                <RankBox label={`Puesto ${divisionLabel(e.division)}`} place={e.divisionRank} total={e.divisionRankPopulation} href={highlight({ division: e.division })} />
              </li>
            ) : null}
            {e.categoryId ? (
              <li>
                <RankBox
                  label="Puesto en categoría"
                  place={e.categoryRank}
                  total={e.categoryRankPopulation}
                  href={highlight({ division: e.division, categoryId: e.categoryId })}
                />
              </li>
            ) : null}
          </ul>
        ) : null}
      </Section>

      {splitRows.length ? (
        <Section labelledBy="splits-title">
          <DuoHeadline as="h2" size="md" serif="Tus" display="Parciales" id="splits-title" />
          <div className="splits-scroll">
            <SplitsTable rows={splitRows} caption={`Parciales de ${name} en ${cfg.name}`} />
          </div>
        </Section>
      ) : null}

      <Section ground="crema" labelledBy="cert-title" className="cert">
        <DuoHeadline as="h2" size="md" serif="Certificado" display="Finisher" id="cert-title" />
        {e.certificateAvailable ? (
          <div className="cert__body">
            {/* eslint-disable-next-line @next/next/no-img-element -- server-rendered PNG, already 1200×630 */}
            <img
              className="cert__img"
              src={`/api/certificado/${e.entryId}?formato=png`}
              alt={`Certificado finisher de ${name}: ${cfg.name} en ${formatDuration(e.officialTimeMs)}, ritmo ${formatPace(e.paceSecondsPerKm)} por kilómetro.`}
              width={1200}
              height={630}
              loading="lazy"
            />
            <div className="cert__actions">
              <Button icon="download" href={`/api/certificado/${e.entryId}?formato=png&descargar=1`} download>
                Descargar certificado (PNG)
              </Button>
              <a className="ops-link cert__pdf" href={`/api/certificado/${e.entryId}?formato=pdf&descargar=1`} download>
                También en PDF
              </a>
            </div>
            <ShareActions url={url} message={share} />
          </div>
        ) : (
          <p className="lede">
            {restricted
              ? "Para cuidar a quienes corren siendo menores de edad, mostramos solo el primer nombre y las iniciales, y el certificado se habilitará cuando la organización lo autorice."
              : finished
                ? "Tu certificado estará disponible cuando verifiquemos este resultado."
                : "El certificado finisher es para quienes cruzan la meta. ¡Nos vemos en la próxima!"}
          </p>
        )}
        <p className="cert__fix body-sm">
          ¿Algo no está bien?{" "}
          <Link className="ops-link" href={`/contacto?tipo=correccion&entrada=${e.entryId}`}>
            Solicitar corrección
          </Link>
        </p>
      </Section>
    </>
  );
}
