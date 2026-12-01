/**
 * OPS RUN 26' components, ported from design-system/components/ops-run.jsx to
 * typed server components. Markup and `ops-` class names are unchanged; the
 * changes are next/link for internal links, real data shapes, and inline
 * styles moved to classes in styles/app.css.
 */
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

/** Internal links use next/link; external ones a plain <a>. */
function A({ href, className, children, ...rest }: { href: string; className?: string; children: ReactNode } & Record<string, unknown>) {
  if (/^(https?:|mailto:|tel:)/.test(href) || href.startsWith("/api/")) {
    return (
      <a href={href} className={className} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className} {...rest}>
      {children}
    </Link>
  );
}

// ------------------------------------------------------------------ Button

export function Button({
  variant = "primary",
  size,
  icon,
  href,
  type = "button",
  disabled,
  download,
  external,
  className,
  children,
}: {
  variant?: "primary" | "secondary" | "ghost";
  size?: "md" | "sm";
  icon?: IconName;
  href?: string;
  type?: "button" | "submit";
  disabled?: boolean;
  download?: boolean;
  external?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const cls = cx("ops-btn", `ops-btn--${variant}`, size === "sm" && "ops-btn--sm", className);
  const kids = (
    <>
      {icon ? <Icon name={icon} /> : null}
      <span>{children}</span>
    </>
  );
  if (href) {
    const extra: Record<string, unknown> = {};
    if (download) extra.download = "";
    if (external) Object.assign(extra, { target: "_blank", rel: "noopener noreferrer" });
    return (
      <A href={href} className={cls} {...extra}>
        {kids}
      </A>
    );
  }
  return (
    <button type={type} className={cls} disabled={disabled}>
      {kids}
    </button>
  );
}

// ------------------------------------------------------------- DuoHeadline

export function DuoHeadline({
  serif,
  display,
  size = "lg",
  as: Tag = "h2",
  order = "serif-first",
  id,
  className,
}: {
  serif: ReactNode;
  display: ReactNode;
  size?: "xl" | "lg" | "md" | "sm";
  as?: "h1" | "h2" | "h3";
  order?: "serif-first" | "display-first";
  id?: string;
  className?: string;
}) {
  const s = (
    <span key="s" className="ops-duo__serif">
      {serif}
    </span>
  );
  const d = (
    <span key="d" className="ops-duo__display">
      {display}
    </span>
  );
  return (
    <Tag id={id} className={cx("ops-duo", `ops-duo--${size}`, order === "display-first" && "ops-duo--reverse", className)}>
      {order === "display-first" ? [d, " ", s] : [s, " ", d]}
    </Tag>
  );
}

// -------------------------------------------------------------------- Chip

export function Chip({ tone = "neutral", className, children }: { tone?: "neutral" | "brand" | "outline" | "danger" | "date"; className?: string; children: ReactNode }) {
  return <span className={cx("ops-chip", `ops-chip--${tone}`, className)}>{children}</span>;
}

// --------------------------------------------------------------------- Bib

const HOLES = [
  { left: 10, top: 10 },
  { right: 10, top: 10 },
  { left: 10, bottom: 34 },
  { right: 10, bottom: 34 },
];

/** Fixed artwork colours (a physical object). 5K = amarillo, 1.5K Niños = blanco. */
export function Bib({
  number,
  distance = "5K",
  variant,
  float,
  tilt,
  event = "Carrera Operación Sonrisa",
  meta = "29 · Noviembre · 2026 · Cochabamba",
  sponsor = "Tigo",
  className,
}: {
  number: string;
  distance?: string;
  variant?: "amarillo" | "blanco";
  float?: boolean;
  tilt?: number;
  event?: string;
  meta?: string;
  sponsor?: string;
  className?: string;
}) {
  const white = (variant ?? (distance === "5K" ? "amarillo" : "blanco")) === "blanco";
  return (
    <div
      className={cx("ops-bib", white && "ops-bib--blanco", float && "ops-bib--float", className)}
      style={tilt ? { transform: `rotate(${tilt}deg)` } : undefined}
      role="img"
      aria-label={`Dorsal ${number}, distancia ${distance}`}
    >
      {HOLES.map((s, i) => (
        <i key={i} className="ops-bib__hole" style={s} />
      ))}
      <div className="ops-bib__top">
        <div>
          <div className="ops-bib__event">{event}</div>
          <div className="ops-bib__meta">{meta}</div>
        </div>
        <div className="ops-bib__sponsor">
          Auspiciador
          <br />
          principal: {sponsor}
        </div>
      </div>
      <div className="ops-bib__body">
        <div className="ops-bib__num">{number}</div>
        <div className="ops-bib__side">
          <div className="ops-bib__stamp">
            <b>{distance}</b>
            <span>DISTANCIA</span>
          </div>
          <div className="ops-bib__speed">
            <i className="ops-bib__speed-1" />
            <i className="ops-bib__speed-2" />
            <i className="ops-bib__speed-3" />
          </div>
        </div>
      </div>
      <div className="ops-bib__foot">
        <span>Organiza: PEP · Operación Sonrisa</span>
        <span>Auspicia: Macor</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- RaceCard

/**
 * Distance selector. The selection lives in the URL, so each card is a link
 * (aria-current marks the active one) rather than a toggle button.
 */
export function RaceCard({
  title,
  subtitle,
  started,
  finished,
  active,
  href,
  pending,
}: {
  title: string;
  subtitle?: string;
  started: number;
  finished: number;
  active?: boolean;
  href: string;
  pending?: boolean;
}) {
  return (
    <Link href={href} className={cx("ops-race", active && "ops-race--active")} aria-current={active ? "true" : undefined} scroll={false}>
      <span className="ops-race__title">{title}</span>
      {subtitle ? <span className="ops-label ops-muted">{subtitle}</span> : null}
      {pending ? (
        <span className="ops-race__line">Resultados aún no publicados</span>
      ) : (
        <>
          <span className="ops-race__line">
            <Icon name="start" />
            <b>{started}</b> largaron
          </span>
          <span className="ops-race__line">
            <Icon name="flag" />
            <b>{finished}</b> finalizaron
          </span>
        </>
      )}
    </Link>
  );
}

// ------------------------------------------------------------ FilterSelect

export type Option = { value: string; label: string };

export function FilterSelect({
  label,
  options,
  groups,
  value,
  defaultValue,
  onChange,
  id,
  name,
}: {
  label: string;
  options?: Option[];
  groups?: { label?: string; options: Option[] }[];
  value?: string;
  defaultValue?: string;
  onChange?: React.ChangeEventHandler<HTMLSelectElement>;
  id: string;
  name?: string;
}) {
  return (
    <div className="ops-select">
      <label htmlFor={id} className="ops-select__label">
        {label}
      </label>
      <select id={id} name={name} className="ops-select__control" value={value} defaultValue={value === undefined ? defaultValue : undefined} onChange={onChange}>
        {(groups ?? [{ options: options ?? [] }]).map((g, gi) => {
          const opts = g.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ));
          return g.label ? (
            <optgroup key={gi} label={g.label}>
              {opts}
            </optgroup>
          ) : (
            opts
          );
        })}
      </select>
      <Icon name="chevron" />
    </div>
  );
}

// ------------------------------------------------------- Results (shared)

export type Status = "OK" | "DNF" | "DSQ" | "DNS" | "PENDING" | "NOREAD";

export interface ResultRowData {
  key: string;
  place?: number | null;
  bib: string;
  name: string;
  /** "Mayor · Damas" */
  meta: string;
  genderPlace?: number | null;
  categoryPlace?: number | null;
  category: string;
  pace?: string;
  time?: string;
  status: Status;
  href?: string | null;
}

export function Place({ place }: { place: number | null | undefined }) {
  const n = place ?? null;
  return <span className={cx("ops-place", n != null && n >= 1 && n <= 3 && `ops-place--${n}`)}>{n == null ? "—" : n}</span>;
}

export function StatusChip({ status }: { status: Status }) {
  if (status === "DNF") return <Chip tone="danger">No finalizó</Chip>;
  if (status === "DSQ") return <Chip tone="danger">Descalificado</Chip>;
  if (status === "DNS") return <Chip tone="outline">No largó</Chip>;
  if (status === "PENDING") return <Chip tone="outline">En verificación</Chip>;
  if (status === "NOREAD") return <Chip tone="outline">Sin lectura</Chip>;
  return null;
}

const SR = "visually-hidden";

export function ResultsTable({
  rows,
  highlightKey,
  genderLabel = "Damas / Varones",
  timeLabel = "Tiempo oficial",
  caption,
}: {
  rows: ResultRowData[];
  highlightKey?: string | null;
  genderLabel?: string;
  timeLabel?: string;
  caption: string;
}) {
  return (
    <table className="ops-table">
      <caption className={SR}>{caption}</caption>
      <thead>
        <tr>
          <th className="c" scope="col">
            Puesto
          </th>
          <th scope="col">Corredor</th>
          <th className="c" scope="col">
            {genderLabel}
          </th>
          <th className="c" scope="col">
            Categoría
          </th>
          <th className="r" scope="col">
            Ritmo
          </th>
          <th className="r" scope="col">
            {timeLabel}
          </th>
          <th scope="col">
            <span className={SR}>Ver ficha</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => {
          const status = r.status !== "OK";
          return (
            <tr key={r.key} id={`e-${r.key}`} className={r.key === highlightKey ? "is-me" : undefined}>
              <td className="c">
                <Place place={status ? null : r.place} />
              </td>
              <td>
                <div className="ops-runner__name">{r.name}</div>
                <div className="ops-runner__meta">
                  <span className="ops-num">#{r.bib}</span>
                  <span aria-hidden="true">·</span>
                  <span>{r.meta}</span>
                </div>
              </td>
              <td className="c ops-num ops-num--cell">{status || r.genderPlace == null ? "—" : r.genderPlace}</td>
              <td className="c">
                <div className="ops-num ops-num--cell">{status || r.categoryPlace == null ? "—" : r.categoryPlace}</div>
                <div className="ops-pace">{r.category}</div>
              </td>
              <td className="r">
                <span className="ops-pace">{status || !r.pace ? "—" : `${r.pace} /km`}</span>
              </td>
              <td className="r">{status ? <StatusChip status={r.status} /> : <span className="ops-time">{r.time}</span>}</td>
              <td className="c">
                {r.href ? (
                  <Link className="ops-row-link" href={r.href} aria-label={`Ver ficha de ${r.name}`}>
                    <Icon name="arrow" />
                  </Link>
                ) : null}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** Mobile results row: the whole row is one link, at least 64px tall. */
export function ResultRow({ row: r, me }: { row: ResultRowData; me?: boolean }) {
  const status = r.status !== "OK";
  const inner = (
    <>
      <Place place={status ? null : r.place} />
      <div>
        <div className="ops-runner__name">{r.name}</div>
        <div className="ops-runner__meta">
          <span className="ops-num">#{r.bib}</span>
          <span aria-hidden="true">·</span>
          <span>{r.meta}</span>
        </div>
      </div>
      <div className="ops-rrow__right">
        {status ? (
          <StatusChip status={r.status} />
        ) : (
          <>
            <div className="ops-time">{r.time}</div>
            <div className="ops-pace">{r.pace ? `${r.pace} /km` : "—"}</div>
          </>
        )}
      </div>
    </>
  );
  const cls = cx("ops-rrow", me && "is-me");
  return r.href ? (
    <Link className={cls} href={r.href} id={`m-${r.key}`}>
      {inner}
    </Link>
  ) : (
    <div className={cls} id={`m-${r.key}`}>
      {inner}
    </div>
  );
}

// ------------------------------------------------------------- TopFiveCard

export function TopFiveCard({
  distance,
  course = "Recorrido completo",
  rows,
  finishers,
  href,
  brand = true,
}: {
  distance: string;
  course?: string;
  rows: ResultRowData[];
  finishers: number;
  href: string;
  /** Yellow header. Only one per screen: pass false for the second card. */
  brand?: boolean;
}) {
  return (
    <section className={cx("ops-top5", !brand && "ops-top5--quiet")} aria-label={`Primeros 5 · ${distance}`}>
      <div className="ops-top5__head">
        <div>
          <div className="ops-label">{course}</div>
          <div className="ops-top5__title">{distance}</div>
        </div>
        <div className="ops-label">Tiempo oficial</div>
      </div>
      <ol className="ops-top5__list">
        {rows.slice(0, 5).map((r) => (
          <li key={r.key} className="ops-top5__item">
            <Place place={r.place} />
            <div>
              <div className="ops-runner__name">{r.href ? <Link href={r.href}>{r.name}</Link> : r.name}</div>
              <div className="ops-runner__meta">
                #{r.bib} · {r.meta}
              </div>
            </div>
            <div className="ops-top5__time">
              <div className="ops-time">{r.time}</div>
              <div className="ops-pace">{r.pace} /km</div>
            </div>
          </li>
        ))}
      </ol>
      <div className="ops-top5__foot">
        <span className="ops-muted ops-top5__count">
          <b className="ops-num">{finishers}</b> finalizaron
        </span>
        <Button size="sm" variant="secondary" href={href}>
          Ver resultados
        </Button>
      </div>
    </section>
  );
}

// ----------------------------------------------------------------- RankBox

export function RankBox({ label, place, total, href, linkLabel = "Ver tabla" }: { label: string; place: number | null; total: number | null; href?: string; linkLabel?: string }) {
  return (
    <div className="ops-rank">
      <span className="ops-label ops-muted">{label}</span>
      <span className="ops-rank__value">
        <b>{place ?? "—"}</b>
        {total != null ? <span className="ops-muted">de {total}</span> : null}
      </span>
      {href ? (
        <Link className="ops-link ops-rank__link" href={href}>
          {linkLabel}
        </Link>
      ) : null}
    </div>
  );
}

// -------------------------------------------------------------- SplitsTable

export interface SplitRow {
  name: string;
  distance: string;
  clock?: string | null;
  pace?: string | null;
  place?: number | null;
  time?: string | null;
  finish?: boolean;
}

export function SplitsTable({ rows, caption }: { rows: SplitRow[]; caption: string }) {
  return (
    <table className="ops-table ops-splits">
      <caption className={SR}>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">Parcial</th>
          <th className="r" scope="col">
            Distancia
          </th>
          <th className="r" scope="col">
            Hora
          </th>
          <th className="r" scope="col">
            Ritmo
          </th>
          <th className="c" scope="col">
            Puesto
          </th>
          <th className="r" scope="col">
            Tiempo
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => {
          const missing = !r.time;
          return (
            <tr key={r.name} className={r.finish ? "is-me" : undefined}>
              <th scope="row">
                <span className="ops-runner__name">{r.name}</span>
                {missing ? <div className="ops-pace">Sin lectura</div> : null}
              </th>
              <td className="r ops-num ops-num--split">{r.distance}</td>
              <td className="r ops-pace">{missing || !r.clock ? "—" : r.clock}</td>
              <td className="r ops-pace">{missing || !r.pace ? "—" : `${r.pace} /km`}</td>
              <td className="c ops-num ops-num--split ops-num--bold">{missing || r.place == null ? "—" : r.place}</td>
              <td className="r">{missing ? <span className="ops-muted">—</span> : <span className="ops-time">{r.time}</span>}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

// -------------------------------------------------------- PodiumCard/Laurel

function Laurel({ place }: { place: 1 | 2 | 3 }) {
  const leaves: ReactNode[] = [];
  for (let i = 0; i < 6; i++) {
    const deg = 255 - i * 22;
    const a = (deg * Math.PI) / 180;
    const x = 48 + 34 * Math.cos(a);
    const y = 46 - 34 * Math.sin(a);
    const rot = 180 - deg + 34;
    leaves.push(<ellipse key={`l${i}`} cx={x} cy={y} rx={4.5} ry={11} transform={`rotate(${rot} ${x} ${y})`} />);
    const x2 = 96 - x;
    leaves.push(<ellipse key={`r${i}`} cx={x2} cy={y} rx={4.5} ry={11} transform={`rotate(${-rot} ${x2} ${y})`} />);
  }
  return (
    <div className={cx("ops-laurel", `ops-laurel--${place}`)}>
      <svg viewBox="0 0 96 84" fill="currentColor" aria-hidden="true">
        {leaves}
      </svg>
      <b>
        {place}
        <span className={SR}>.º puesto</span>
      </b>
    </div>
  );
}

export function PodiumCard({
  place,
  category,
  name,
  bib,
  meta,
  time,
  pace,
  href,
}: {
  place: 1 | 2 | 3;
  category: string;
  name: string;
  bib: string;
  meta: string;
  time: string;
  pace: string;
  href?: string | null;
}) {
  return (
    <article className="ops-podium">
      <Laurel place={place} />
      <Chip tone="outline">{category}</Chip>
      <h4 className="ops-runner__name ops-podium__name">{href ? <Link href={href}>{name}</Link> : name}</h4>
      <div className="ops-runner__meta">
        #{bib} · {meta}
      </div>
      <div className="ops-podium__stats">
        <div>
          <div className="ops-label ops-muted">Tiempo</div>
          <div className="ops-time">{time}</div>
        </div>
        <div className="ops-podium__pace">
          <div className="ops-label ops-muted">Ritmo</div>
          <div className="ops-time">{pace}</div>
        </div>
      </div>
    </article>
  );
}

// -------------------------------------------------------------- ImpactStat

export function ImpactStat({ value, label, note }: { value: string; label: string; note?: string }) {
  return (
    <div className="ops-impact">
      <span className="ops-impact__value">{value}</span>
      <span className="ops-label">{label}</span>
      {note ? <span className="ops-impact__note">{note}</span> : null}
    </div>
  );
}

// ------------------------------------------------------------- Certificate

/** HTML preview of the finisher certificate (the PNG is rendered server-side with the same layout). */
export function Certificate({
  name,
  time,
  pace,
  distance,
  category,
  place,
  date = "29 de noviembre de 2026",
  event = "Carrera Operación Sonrisa 2026",
  variant = "noche",
}: {
  name: string;
  time: string;
  pace: string;
  distance: string;
  category?: string;
  place?: number | null;
  date?: string;
  event?: string;
  variant?: "noche" | "amarillo";
}) {
  return (
    <div
      className={cx("ops-cert", variant === "amarillo" && "ops-cert--amarillo")}
      role="img"
      aria-label={`Certificado finisher de ${name}: ${time} en ${distance}`}
    >
      <div className="ops-cert__band" aria-hidden="true" />
      <div>
        <span className="ops-cert__tag">{event}</span>
        <div className="ops-cert__name">{name}</div>
        <div className="ops-cert__line">
          {date}
          {"  |  "}
          {distance}
          {category ? `  |  ${category}` : ""}
        </div>
      </div>
      <div className="ops-cert__nums">
        <div>
          <b>{time}</b>
          <span>Tiempo oficial</span>
        </div>
        <div>
          <b>{pace}</b>
          <span>Ritmo min/km</span>
        </div>
        {place ? (
          <div>
            <b>{place}</b>
            <span>Puesto general</span>
          </div>
        ) : null}
      </div>
      <div className="ops-cert__foot">
        <div className="ops-cert__quote">
          Para cada persona
          <br />
          que cruce la meta.
        </div>
        <div className="ops-cert__sponsors">
          Organiza: PEP · Operación Sonrisa
          <br />
          Auspicia: Tigo · Macor
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------ SponsorStrip

export function SponsorStrip({ groups, lead }: { groups: { label: string; items: { name: string; logo?: string }[] }[]; lead?: boolean }) {
  return (
    <div className={cx("ops-sponsors", lead && "ops-sponsors--lead")}>
      {groups.map((g) => (
        <div key={g.label} className="ops-sponsors__group">
          <span className="ops-label ops-muted">{g.label}</span>
          <ul className="ops-sponsors__logos">
            {g.items.map((it) => (
              <li key={it.name} className="ops-sponsors__slot">
                {/* eslint-disable-next-line @next/next/no-img-element -- sponsor logo files are used as supplied */}
                {it.logo ? <img src={it.logo} alt={it.name} /> : it.name}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
