import { SITE } from "@/platform/config";
import { WORD } from "./logo-paths";
import s from "./Logo.module.css";

const { cx, cy, r } = WORD.loz;
const pt = (x: number, y: number) => `${+x.toFixed(2)},${+y.toFixed(2)}`;
const N = pt(cx, cy - r), E = pt(cx + r, cy), S = pt(cx, cy + r), W = pt(cx - r, cy), C = pt(cx, cy);

/** The four facets of the lozenge, each with the direction it flies in from. */
const FACETS = [
  { k: "tl", pts: `${W} ${N} ${C}`, dx: -1, dy: -1 },
  { k: "tr", pts: `${N} ${E} ${C}`, dx: 1, dy: -1 },
  { k: "br", pts: `${E} ${S} ${C}`, dx: 1, dy: 1 },
  { k: "bl", pts: `${S} ${W} ${C}`, dx: -1, dy: 1 },
] as const;

export type LogoState = "idle" | "intro" | "forge";

/**
 * The wordmark: "day ◆ gem" in Fraunces (outlined, so no web font is needed) with a cut lozenge
 * between the words. `state` plays the lozenge animations; `done` marks today's set as complete.
 */
export function Wordmark({ height = 22, state = "idle", done = false }: { height?: number; state?: LogoState; done?: boolean }) {
  const [x, y, w, h] = WORD.box;
  return (
    <svg
      className={s.word}
      width={(height * w) / h}
      height={height}
      viewBox={`${x} ${y} ${w} ${h}`}
      role="img"
      aria-label={SITE.name}
      data-state={state}
      data-done={done || undefined}
    >
      <path d={WORD.day} fill="currentColor" />
      <path d={WORD.gem} fill="currentColor" />
      <g className={s.loz}>
        <circle className={s.flash} cx={cx} cy={cy} r={r * 1.9} />
        {FACETS.map((f) => (
          <polygon
            key={f.k}
            className={`${s.facet} ${s[f.k]}`}
            points={f.pts}
            style={{ "--dx": `${f.dx * r * 0.9}px`, "--dy": `${f.dy * r * 0.9}px` } as React.CSSProperties}
          />
        ))}
      </g>
    </svg>
  );
}
