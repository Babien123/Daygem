import type { CSSProperties } from "react";
import s from "./Span.module.css";

/*
 * Hexagon tiles with a flat top, 100 wide, seen a little from the front: a face and a thick side below it.
 * Light parts are flat fills in SVG: phones that force dark pages leave those alone.
 */
export const HEX = 86.6;
/** The middle of the hexagon in column `c` and row `r` of a board that leans down to the right. */
export const spot = (r: number, c: number) => [50 + 75 * c, HEX / 2 + HEX * (r + c / 2)] as const;

const hex = (k: number, dy = 0) => `M${50 - 50 * k} ${43.3 + dy}L${50 - 25 * k} ${43.3 - 43.3 * k + dy}H${50 + 25 * k}L${50 + 50 * k} ${43.3 + dy}L${50 + 25 * k} ${43.3 + 43.3 * k + dy}H${50 - 25 * k}Z`;
const [FACE, INNER, WHOLE] = [hex(0.95), hex(0.74, -1), hex(1)];
const SIDE = "M2.5 43.3L26.3 84.400H73.700L97.5 43.300V63.300L73.7 104.400H26.300L2.5 63.300Z";

export type Owner = "you" | "ai" | "gold";

export function TileShape({ owner, tone = 0 }: { owner?: Owner; tone?: number }) {
  return (
    <g className={s.tile} data-owner={owner} data-tone={owner ? undefined : tone}>
      <path d={SIDE} className={s.side} />
      <path d={FACE} className={s.face} />
      <path d={INNER} className={s.inner} />
      <path d="M8 41L28.5 5.500H71.5" className={s.lit} />
      {owner === "gold" && <path d="M50 19l7.3 15.2 16.7 2.2-12.2 11.6 3 16.600L50 56.500l-14.8 8.1 3-16.600L26 36.400l16.7-2.200z" className={s.star} />}
    </g>
  );
}

/** What a finger or a pointer can hit: exactly the hexagon, not the box round it. */
export const HitArea = () => <path d={WHOLE} className={s.hit} />;

type Point = readonly [number, number];

export interface Rail {
  side: "you" | "ai";
  points: readonly Point[];
}

/** The plate under the tiles, and the four rails along its edges in the colour of whoever must reach them. */
export function Base({ spots, rails }: { spots: readonly Point[]; rails: Rail[] }) {
  const all = spots.map(([x, y]) => `M${x - 50} ${y}L${x - 25} ${y - 43.3}H${x + 25}L${x + 50} ${y}L${x + 25} ${y + 43.3}H${x - 25}Z`).join("");
  return (
    <>
      <path d={all} transform="translate(0 26)" className={s.plateLo} />
      <path d={all} transform="translate(0 8)" className={s.plate} />
      {rails.map(({ side, points }, k) => {
        const d = `M${points.map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L")}`;
        return (
          <g key={k} data-side={side} className={s.rail}>
            <path d={d} transform="translate(0 9)" className={s.railLo} />
            <path d={d} className={s.railTop} />
            <path d={d} className={s.railLit} />
          </g>
        );
      })}
    </>
  );
}

/** The light along your chain of tiles. `lines` go from middle to middle. */
export function Road({ lines }: { lines: ReadonlyArray<readonly [Point, Point]> }) {
  if (!lines.length) return null;
  const d = lines.map(([a, b]) => `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`).join("");
  return (
    <g className={s.road}>
      <path d={d} className={s.roadLo} />
      <path d={d} className={s.roadTop} />
    </g>
  );
}

/** The whole winning road in one stroke, drawn from edge to edge. */
export const Finish = ({ side, points }: { side: "you" | "ai"; points: readonly Point[] }) => (
  <g data-side={side} className={s.finish} style={{ "--n": points.length } as CSSProperties}>
    <path d={`M${points.map((p) => p.join(" ")).join("L")}`} pathLength={1} className={s.finishLo} />
    <path d={`M${points.map((p) => p.join(" ")).join("L")}`} pathLength={1} className={s.finishTop} />
  </g>
);
