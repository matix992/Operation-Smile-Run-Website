import "server-only";
import { OPS_RUN_LOGO, TIGO_LOGO } from "@/lib/brand/logos";
import { LOGO_ID, TIGO_ID } from "./Logo";

/** The logo path data, once per page (root layout). <Logo /> and <TigoMark /> reference these symbols. */
export function LogoSprite() {
  return (
    <svg aria-hidden="true" focusable="false" width="0" height="0" style={{ position: "absolute", overflow: "hidden" }}>
      <symbol id={LOGO_ID} viewBox={`0 0 ${OPS_RUN_LOGO.width} ${OPS_RUN_LOGO.height}`}>
        <path d={OPS_RUN_LOGO.mark} style={{ fill: "var(--logo-mark, currentColor)" }} />
        <path d={OPS_RUN_LOGO.text} style={{ fill: "var(--logo-text, currentColor)" }} />
      </symbol>
      <symbol id={TIGO_ID} viewBox={`0 0 ${TIGO_LOGO.width} ${TIGO_LOGO.height}`}>
        <path d={TIGO_LOGO.d} fill="currentColor" />
      </symbol>
    </svg>
  );
}
