/**
 * Layout primitives. Pages compose only these plus the ops components.
 *  - Container: max-width var(--container-max), 24px gutters (16px on mobile).
 *  - Section: full-bleed square band; ground = surface | band | sunken | crema.
 *  - Grid: 12 columns desktop, 8 tablet, 4 mobile.
 *  - Photo: olive duotone + grain; neutral placeholder until photos are supplied.
 */
import type { CSSProperties, ReactNode } from "react";

type Ground = "surface" | "band" | "sunken" | "crema";

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={className ? `l-container ${className}` : "l-container"}>{children}</div>;
}

export function Section({
  ground = "surface",
  children,
  className,
  labelledBy,
  label,
  tight,
  as: Tag = "section",
}: {
  ground?: Ground;
  children: ReactNode;
  className?: string;
  /** id of the section's DuoHeadline */
  labelledBy?: string;
  label?: string;
  /** Half padding: for page heads that sit right under the header. */
  tight?: boolean;
  as?: "section" | "div" | "header";
}) {
  return (
    <Tag
      className={["l-section", `l-section--${ground}`, tight && "l-section--tight", className].filter(Boolean).join(" ")}
      data-theme={ground === "crema" ? "crema" : undefined}
      aria-labelledby={labelledBy}
      aria-label={label}
    >
      <div className="l-container">{children}</div>
    </Tag>
  );
}

/**
 * span = columns at desktop (of 12). Tablet maps to 8 columns and mobile to 4
 * proportionally (rounded up), so a 6/12 block is 4/8 and 4/4 (full width).
 */
export function Grid({ children, className, align }: { children: ReactNode; className?: string; align?: "start" | "center" | "end" }) {
  return <div className={["l-grid", align && `l-grid--${align}`, className].filter(Boolean).join(" ")}>{children}</div>;
}

export function Col({ span = 12, start, children, className }: { span?: number; start?: number; children: ReactNode; className?: string }) {
  const style = {
    "--span": span,
    "--span-t": Math.min(8, Math.ceil((span * 8) / 12)),
    ...(start ? { "--start": start } : {}),
  } as CSSProperties;
  return (
    <div className={["l-col", start && "l-col--start", className].filter(Boolean).join(" ")} style={style}>
      {children}
    </div>
  );
}

/**
 * Runner/medal/cause photo with the olive duotone (grayscale, oliva multiply at
 * --photo-duotone-opacity, grain at --grain-opacity). Without `src` it renders
 * the neutral placeholder. TODO(organizer): supply photos (no children's faces
 * without written consent from the foundation).
 */
export function Photo({ src, alt = "", ratio = "4 / 5", className }: { src?: string; alt?: string; ratio?: string; className?: string }) {
  return (
    <div className={["l-photo", !src && "l-photo--placeholder", className].filter(Boolean).join(" ")} style={{ aspectRatio: ratio }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- treated with CSS filters; supplied later */}
      {src ? <img src={src} alt={alt} loading="lazy" /> : null}
    </div>
  );
}
