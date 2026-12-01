import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bib } from "@/components/athletes/Bib";
import { ShareActions } from "@/components/athletes/ShareActions";
import { TimeHistogram } from "@/components/athletes/TimeHistogram";
import { AwardMark, StatusBadge } from "@/components/ui/Badges";
import { Icon } from "@/components/ui/Icon";
import { SmileArc } from "@/components/ui/SmileArc";
import { EVENT, getRaceConfig, SITE } from "@/config/event";
import { categoryWithAges, divisionLabel, categoryLabel, entryName, rankText } from "@/lib/data/labels";
import { getEntry, getProfileEntries, getRace, pageOf, resultsHref, timeHistogram } from "@/lib/data/results";
import { formatDuration, formatPace, formatSpeed, formatDifference, isoDuration } from "@/lib/formatting/time";
import { formatEventDate } from "@/lib/formatting/dates";

export const dynamicParams = false;

export function generateStaticParams() {
  return getProfileEntries().map((e) => ({ entryId: e.entryId }));
}

type Props = { params: Promise<{ entryId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = getEntry((await params).entryId);
  if (!e || !e.profileAvailable) return { title: "Resultado no encontrado", robots: { index: false } };
  const race = getRaceConfig(e.raceId)!;
  const name = entryName(e);
  const description = `${name} completó los ${race.name} de la ${EVENT.name} en ${formatDuration(e.officialTimeMs)}. Posición general: ${rankText(e.overallRank, e.overallRankPopulation)}.`;
  return {
    title: `${name} — ${race.name}`,
    description,
    alternates: { canonical: `/resultados/${e.entryId}` },
    robots: e.indexable ? undefined : { index: false, follow: true },
    openGraph: { title: `${name} · ${race.name} en ${formatDuration(e.officialTimeMs)}`, description, url: `/resultados/${e.entryId}` },
  };
}

export default async function AthletePage({ params }: Props) {
  const e = getEntry((await params).entryId);
  if (!e || !e.profileAvailable) notFound();
  const race = getRace(e.raceId)!;
  const cfg = race.config;
  const name = entryName(e);
  const finished = e.status === "FINISHED" && e.officialTimeMs != null;
  const provisionalAwards = cfg.awards.status !== "confirmed";
  const url = `${SITE.url}/resultados/${e.entryId}`;
  const restricted = e.visibility === "restricted";

  const overallHref = resultsHref({ raceId: e.raceId, page: pageOf(e, {}) });
  const divisionHref = resultsHref({ raceId: e.raceId, division: e.division, page: pageOf(e, { division: e.division }) });
  const categoryHref = resultsHref({ raceId: e.raceId, division: e.division, categoryId: e.categoryId, page: pageOf(e, { division: e.division, categoryId: e.categoryId }) });

  const hist = finished && !restricted ? timeHistogram(e.raceId) : null;
  const median = race.stats.medianTimeMs;
  const aheadPct =
    finished && e.overallRank && e.overallRankPopulation && e.overallRankPopulation > 1
      ? Math.floor(((e.overallRankPopulation - e.overallRank) / (e.overallRankPopulation - 1)) * 100)
      : null;

  const shareMessage = finished
    ? `¡Completé los ${cfg.name} de la ${EVENT.name} en ${formatDuration(e.officialTimeMs)}! Puesto ${e.overallRank} de ${e.overallRankPopulation}.`
    : `Mi resultado en la ${EVENT.name}.`;

  return (
    <article>
      <div className="page-head">
        <div className="container">
          <Link href={overallHref} className="back-link">
            <Icon name="arrowLeft" size="s" /> Resultados {cfg.name}
          </Link>
          <div className="athlete-head">
            <div>
              <h1 className="athlete-head__name">{name}</h1>
              <SmileArc className="arc" />
              <p className="athlete-head__meta tnum">
                <span>Dorsal {e.bib}</span>
                <span>{cfg.name}</span>
                {e.categoryId ? <span>{categoryWithAges(e.categoryId)}</span> : null}
                {e.division ? <span>{divisionLabel(e.division)}</span> : null}
                {e.club ? <span>{e.club}</span> : null}
              </p>
              <div className="athlete-head__badges">
                <StatusBadge status={e.status} />
                {e.awards.map((a) => (
                  <AwardMark key={a.groupId} award={a} provisional={provisionalAwards} />
                ))}
                {e.awards.length && provisionalAwards ? <span className="badge badge--provisional">Podio pendiente de confirmación</span> : null}
              </div>
            </div>
            <div className="athlete-head__bib">
              <Bib number={e.bib} race={cfg.name} />
            </div>
          </div>
          {restricted ? (
            <p className="notice" style={{ marginTop: "var(--space-5)" }}>
              <Icon name="info" size="s" />
              <span>
                Para proteger a participantes menores de edad, en esta categoría mostramos solo el primer nombre y las
                iniciales. <Link href="/privacidad">Más información</Link>.
              </span>
            </p>
          ) : null}
        </div>
      </div>

      <div className="container stack" style={{ paddingBlock: "var(--space-6) var(--space-8)" }}>
        <section aria-labelledby="result-title" className="result-main">
          <div className="card time-card">
            <h2 id="result-title" className="time-card__label">
              Tiempo oficial <span className="muted">(tiempo general)</span>
            </h2>
            <p className="time-card__time">
              <time dateTime={isoDuration(e.officialTimeMs)}>{formatDuration(e.officialTimeMs)}</time>
            </p>
            <dl className="facts time-card__rows">
              {race.stats.hasChipTimes ? (
                <div>
                  <dt>Tiempo chip</dt>
                  <dd>{e.chipTimeMs != null ? formatDuration(e.chipTimeMs) : <small>{e.chipTimeNote ?? "No disponible"}</small>}</dd>
                </div>
              ) : null}
              <div>
                <dt>Ritmo promedio</dt>
                <dd>
                  {formatPace(e.paceSecondsPerKm)} <small>min/km</small>
                </dd>
              </div>
              <div>
                <dt>Velocidad promedio</dt>
                <dd>
                  {formatSpeed(e.averageSpeedKmh)} <small>km/h</small>
                </dd>
              </div>
              <div>
                <dt>Distancia</dt>
                <dd>
                  {(cfg.distanceMeters / 1000).toLocaleString("es-BO")} <small>km</small>
                </dd>
              </div>
            </dl>
            {race.stats.hasChipTimes ? (
              <p className="time-card__explain">
                El tiempo general se mide desde la señal de salida; el tiempo chip, desde que cruzaste la línea de salida
                hasta la meta.
              </p>
            ) : null}
          </div>

          <div className="stack-s">
            <h2 className="subhead" style={{ marginBottom: 0 }}>
              Posiciones
            </h2>
            <div className="rank-grid" style={{ gridTemplateColumns: "1fr" }}>
              <Link href={overallHref} className="rank-card">
                <span className="rank-card__label">Posición general</span>
                <span className="rank-card__value">
                  {e.overallRank ?? "—"} <small>de {e.overallRankPopulation ?? "—"}</small>
                </span>
                <span className="rank-card__scope">Llegadas en {cfg.name}</span>
              </Link>
              {e.division ? (
                <Link href={divisionHref} className="rank-card">
                  <span className="rank-card__label">Posición por género</span>
                  <span className="rank-card__value">
                    {e.divisionRank ?? "—"} <small>de {e.divisionRankPopulation ?? "—"}</small>
                  </span>
                  <span className="rank-card__scope">{divisionLabel(e.division)}</span>
                </Link>
              ) : null}
              {e.categoryId ? (
                <Link href={categoryHref} className="rank-card">
                  <span className="rank-card__label">Posición por categoría</span>
                  <span className="rank-card__value">
                    {e.categoryRank ?? "—"} <small>de {e.categoryRankPopulation ?? "—"}</small>
                  </span>
                  <span className="rank-card__scope">
                    {categoryLabel(e.categoryId)} · {divisionLabel(e.division)}
                  </span>
                </Link>
              ) : null}
            </div>
          </div>
        </section>

        {hist && median != null && aheadPct != null ? (
          <section aria-labelledby="insight-title" className="card insight">
            <h2 id="insight-title" className="insight__headline">
              Llegaste antes que el {aheadPct} % de quienes completaron los {cfg.name}
            </h2>
            <p className="insight__sub tnum">
              Tiempo mediano de la carrera: {formatDuration(median)}. Tu tiempo: {formatDuration(e.officialTimeMs)} (
              {formatDifference(e.officialTimeMs! - median)} respecto a la mediana).
            </p>
            <TimeHistogram bins={hist.bins} binMs={hist.binMs} myTimeMs={e.officialTimeMs!} />
          </section>
        ) : null}

        <section aria-labelledby="share-title">
          <h2 id="share-title" className="subhead">
            Compartir resultado
          </h2>
          <ShareActions url={url} message={shareMessage} subject={`Mi resultado — ${EVENT.name}`} />
        </section>

        <section aria-labelledby="cert-title">
          <h2 id="cert-title" className="subhead">
            Certificado de finalización
          </h2>
          {e.certificateAvailable ? (
            <div className="cert">
              <a className="cert__preview" href={`/api/certificado/${e.entryId}?formato=png`} target="_blank" rel="noopener">
                {/* eslint-disable-next-line @next/next/no-img-element -- generated image; next/image would re-encode it */}
                <img
                  src={`/api/certificado/${e.entryId}?formato=png&vista=1`}
                  alt={`Vista previa del certificado de ${name}: ${cfg.name} en ${formatDuration(e.officialTimeMs)}`}
                  loading="lazy"
                  width={1754}
                  height={1240}
                />
              </a>
              <div>
                <p>
                  Tu certificado personalizado con tu tiempo oficial, ritmo y posición, listo para imprimir o compartir.
                </p>
                <div className="cert__actions">
                  <a className="btn btn--primary" href={`/api/certificado/${e.entryId}?formato=png&descargar=1`} download>
                    <Icon name="download" size="s" /> Descargar PNG
                  </a>
                  <a className="btn btn--secondary" href={`/api/certificado/${e.entryId}?formato=pdf&descargar=1`} download>
                    <Icon name="file" size="s" /> Descargar PDF
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <p className="notice">
              <Icon name="info" size="s" />
              <span>
                {restricted
                  ? "Los certificados de esta categoría se habilitarán cuando la organización confirme la autorización de publicación para participantes menores de edad."
                  : "El certificado estará disponible cuando este resultado haya sido verificado."}
              </span>
            </p>
          )}
        </section>

        <section aria-labelledby="fix-title" className="card card__body" style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-4)", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <h2 id="fix-title" className="card__title">
              ¿Algún dato es incorrecto?
            </h2>
            <p className="small muted" style={{ marginTop: "var(--space-1)" }}>
              Nombre, dorsal, categoría o tiempo. La organización revisa cada solicitud antes de modificar los resultados.
            </p>
          </div>
          <Link href={`/contacto?tipo=correccion&entrada=${e.entryId}`} className="btn btn--secondary">
            <Icon name="edit" size="s" /> Solicitar corrección de resultado
          </Link>
        </section>

        <p className="small muted">
          {EVENT.name} · {formatEventDate(EVENT.date)} · {EVENT.city}
        </p>
      </div>
    </article>
  );
}
