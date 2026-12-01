import type { AwardRef, ResultStatus } from "@/schemas";
import { STATUS_LABEL } from "@/lib/data/labels";

export function StatusBadge({ status }: { status: ResultStatus }) {
  const cls = status === "FINISHED" ? "badge badge--status-finished" : "badge badge--status-pending";
  return <span className={cls}>{STATUS_LABEL[status]}</span>;
}

/**
 * Award indicator: color is never the only signal — the position and the
 * podium name are always written out.
 */
export function AwardMark({ award, provisional }: { award: AwardRef; provisional?: boolean }) {
  const pos = Math.min(award.position, 3);
  return (
    <span className={`award-mark award-mark--${pos}`} title={provisional ? "Podio pendiente de confirmación" : undefined}>
      <span className="medal-dot" aria-hidden="true" />
      {award.position}.º {award.label}
      {provisional ? <span className="visually-hidden"> (pendiente de confirmación)</span> : null}
    </span>
  );
}
