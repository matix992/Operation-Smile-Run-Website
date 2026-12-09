import "server-only";
/**
 * Draws primitives (./prims.ts) as a satori tree: every primitive absolutely
 * positioned in a W × H box. Used for every PNG (bib card / Open Graph image,
 * certificate preview, Instagram Story).
 */
import type { CSSProperties, ReactNode } from "react";
import { SATORI_FONT } from "./assets";
import { textLeft, type Metrics, type Prim } from "./prims";

const abs = (x: number, y: number, w?: number, h?: number): CSSProperties => ({ position: "absolute", left: x, top: y, ...(w != null ? { width: w } : {}), ...(h != null ? { height: h } : {}) });

function hexA(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function svgUri(svg: string) {
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

function draw(p: Prim, i: number, m: Metrics, W: number, H: number): ReactNode {
  switch (p.kind) {
    case "rect": {
      const r = p.roundRight ? `0 ${p.h / 2}px ${p.h / 2}px 0` : p.r ? `${p.r}px` : 0;
      return (
        <div
          key={i}
          style={{
            ...abs(p.x, p.y, p.w, p.h),
            background: p.fill ?? "transparent",
            borderRadius: r,
            ...(p.stroke ? { border: `${p.strokeWidth ?? 1}px solid ${p.stroke}` } : {}),
            ...(p.opacity != null ? { opacity: p.opacity } : {}),
          }}
        />
      );
    }
    case "circle":
      return (
        <div
          key={i}
          style={{
            ...abs(p.cx - p.r, p.cy - p.r, p.r * 2, p.r * 2),
            borderRadius: p.r,
            background: p.fill ?? "transparent",
            ...(p.stroke ? { border: `${p.strokeWidth ?? 1}px solid ${p.stroke}` } : {}),
          }}
        />
      );
    case "path":
      return (
        <svg key={i} style={abs(p.x, p.y)} width={p.vw * p.scale} height={p.vh * p.scale} viewBox={`0 0 ${p.vw} ${p.vh}`} overflow="visible">
          <path d={p.d} fill={p.fill ?? "none"} stroke={p.stroke ?? "none"} strokeWidth={p.strokeWidth ?? 0} strokeLinejoin="round" opacity={p.opacity ?? 1} />
        </svg>
      );
    case "shadow":
      return <div key={i} style={{ ...abs(p.x, p.y, p.w, p.h), borderRadius: p.r, background: "transparent", boxShadow: `${p.dx}px ${p.dy}px ${p.blur}px ${hexA(p.color, p.opacity)}` }} />;
    case "svg":
      // eslint-disable-next-line @next/next/no-img-element -- satori, not the DOM
      return <img key={i} src={svgUri(p.svg)} width={p.w} height={p.h} style={abs(p.x, p.y, p.w, p.h)} alt="" />;
    case "group": {
      let inner: ReactNode = <Layer prims={p.children} m={m} W={W} H={H} />;
      if (p.clip) {
        const c = p.clip;
        inner = (
          <div style={{ ...abs(c.x, c.y, c.w, c.h), display: "flex", overflow: "hidden", borderRadius: c.r ?? 0 }}>
            <div style={{ ...abs(-c.x, -c.y, W, H), display: "flex" }}>{inner}</div>
          </div>
        );
      }
      return (
        <div
          key={i}
          style={{
            ...abs(0, 0, W, H),
            display: "flex",
            ...(p.rotate ? { transform: `rotate(${p.rotate.deg}deg)`, transformOrigin: `${p.rotate.cx}px ${p.rotate.cy}px` } : {}),
          }}
        >
          {inner}
        </div>
      );
    }
    case "text": {
      // CSS places the baseline at top + half-leading + ascent (line-height 1).
      const asc = m.ascent(p.font);
      const desc = m.descent(p.font);
      const top = p.y - asc * p.size - (p.size - (asc - desc) * p.size) / 2;
      return (
        <div
          key={i}
          style={{
            ...abs(textLeft(p), top),
            fontSize: p.size,
            lineHeight: 1,
            letterSpacing: p.tracking,
            whiteSpace: "pre", // keep the spaces at run boundaries (the layout measured them)
            color: p.fill,
            ...(p.opacity != null ? { opacity: p.opacity } : {}),
            ...SATORI_FONT[p.font],
          }}
        >
          {p.text}
        </div>
      );
    }
  }
}

function Layer({ prims, m, W, H }: { prims: Prim[]; m: Metrics; W: number; H: number }) {
  return <div style={{ ...abs(0, 0, W, H), display: "flex" }}>{prims.map((p, i) => draw(p, i, m, W, H))}</div>;
}

/** The scene as a satori tree. */
export function SceneArt({ prims, m, W, H }: { prims: Prim[]; m: Metrics; W: number; H: number }) {
  return (
    <div style={{ width: W, height: H, display: "flex", position: "relative", overflow: "hidden" }}>
      <Layer prims={prims} m={m} W={W} H={H} />
    </div>
  );
}
