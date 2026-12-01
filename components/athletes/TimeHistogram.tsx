import { formatDuration } from "@/lib/formatting/time";

/**
 * Finish-time distribution (1-minute bins), single series, athlete's bin
 * highlighted and direct-labeled. Bars are SVG (stretched to the container);
 * all text is HTML so it stays legible at every width. Each column has a
 * hover tooltip (<title>) with a full-height hit target, and a table view.
 */
export function TimeHistogram({ bins, binMs, myTimeMs }: { bins: { start: number; count: number }[]; binMs: number; myTimeMs: number }) {
  const W = bins.length * 10;
  const H = 100;
  const max = Math.max(...bins.map((b) => b.count));
  const myIdx = bins.findIndex((b) => myTimeMs >= b.start && myTimeMs < b.start + binMs);
  const labelEvery = Math.max(1, Math.ceil(bins.length / 5));
  const pct = (i: number) => ((i + 0.5) / bins.length) * 100;
  const myCount = bins[myIdx]?.count ?? 0;

  return (
    <figure className="histo-wrap">
      <figcaption className="visually-hidden">
        Distribución de tiempos de llegada: número de llegadas por minuto de tiempo oficial. Tu tiempo, {formatDuration(myTimeMs)}, está en la
        columna resaltada.
      </figcaption>
      <div className="histo-plot">
        {myIdx >= 0 ? (
          <span className="histo-marker" style={{ left: `${pct(myIdx)}%`, bottom: `${(myCount / max) * 100}%` }}>
            Tu tiempo
          </span>
        ) : null}
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="histo" aria-hidden="true" focusable="false">
          {bins.map((b, i) => {
            const h = (b.count / max) * H;
            return (
              <g key={b.start}>
                <title>{`${formatDuration(b.start)}–${formatDuration(b.start + binMs)}: ${b.count} ${b.count === 1 ? "llegada" : "llegadas"}${i === myIdx ? " (tu tiempo)" : ""}`}</title>
                <rect className="hit" x={i * 10} y={0} width={10} height={H} />
                {b.count > 0 ? <rect className={i === myIdx ? "bar bar--me" : "bar"} x={i * 10 + 1} y={H - h} width={8} height={h} /> : null}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="histo-axis" aria-hidden="true">
        {bins.map((b, i) =>
          i % labelEvery === 0 ? (
            <span key={b.start} style={{ left: `${pct(i)}%` }}>
              {formatDuration(b.start)}
            </span>
          ) : null,
        )}
      </div>
      <details className="small histo-table">
        <summary>Ver como tabla</summary>
        <table className="rtable">
          <caption className="visually-hidden">Llegadas por minuto de tiempo oficial</caption>
          <thead>
            <tr>
              <th scope="col">Tiempo</th>
              <th scope="col" className="num">
                Llegadas
              </th>
            </tr>
          </thead>
          <tbody>
            {bins.map((b, i) => (
              <tr key={b.start} style={i === myIdx ? { fontWeight: 600 } : undefined}>
                <td className="tnum">
                  {formatDuration(b.start)}–{formatDuration(b.start + binMs)}
                  {i === myIdx ? " (tu tiempo)" : ""}
                </td>
                <td className="num tnum">{b.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
