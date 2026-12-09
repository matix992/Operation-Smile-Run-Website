/**
 * The OPS RUN 26' smile logo (and the Tigo mark used on the bib).
 *
 * The path data is sent once per page: <LogoSprite /> (LogoSprite.tsx,
 * rendered by the root layout) holds it in <symbol>s, and every <Logo /> / <TigoMark /> is a
 * lightweight <use> of it. Colours come from CSS custom properties, which
 * inherit into the <use> tree:
 *   --logo-mark  smile, eyes and speed lines (Noche: amarillo)
 *   --logo-text  the "OPS RUN 26'" lettering (Noche: blanco)
 * `.ops-logo--mono` (and the Crema theme) draw both in currentColor.
 */
import { LOGO_SIZE, TIGO_SIZE } from "@/lib/brand/logo-size";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export const LOGO_ID = "ops-run-logo";
export const TIGO_ID = "tigo-logo";

/** The event logo. Pass `label` when it is the only name of a link or image; omit it when decorative. */
export function Logo({ label, mono, className }: { label?: string; mono?: boolean; className?: string }) {
  return (
    <svg
      className={cx("ops-logo", mono && "ops-logo--mono", className)}
      viewBox={`0 0 ${LOGO_SIZE.width} ${LOGO_SIZE.height}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <use href={`#${LOGO_ID}`} />
    </svg>
  );
}

/** Principal sponsor mark, as printed on the official bib (decorative there: the bib has its own label). */
export function TigoMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox={`0 0 ${TIGO_SIZE.width} ${TIGO_SIZE.height}`} aria-hidden="true" focusable="false">
      <use href={`#${TIGO_ID}`} />
    </svg>
  );
}
