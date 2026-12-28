import type { CSSProperties, ReactNode } from "react";
import { iso, type Pt, pts } from "@/games/kit/spatial-iso";
import c from "./Cubes.module.css";

/**
 * The toy blocks of the spatial games (Blocks, Viewpoint, Cast, Roll): isometric cubes with soft corners, a bright
 * top and a dark seam between them, so they are easy to count, standing on a thick plate. +x runs down-right,
 * +y down-left, as in kit/spatial-iso. Their colour is the hue of whatever they stand in (paint() from palette.ts,
 * or the subject's own, see .hero in Cubes.module.css); one <CubePaint> per hue holds the shading.
 */

/** One unit in the drawing: a cube is 2A wide and 2A high. */
export const A = 20;
export const P = (x: number, y: number, z: number): Pt => iso(x, y, z, A);

/** A shape drawn a little smaller than it is: its thick round outline fills it up again, and the corners come out soft. */
const soft = (by: number, f: Pt[]): string => {
  const cx = f.reduce((a, p) => a + p[0], 0) / f.length;
  const cy = f.reduce((a, p) => a + p[1], 0) / f.length;
  return pts(...f.map(([x, y]): Pt => [cx + (x - cx) * by, cy + (y - cy) * by]));
};
/** The outline of such a shape with its edge, as one path: see-through paint has to cover it in one go. */
const softPath = (by: number, r: number, f: Pt[]): string => {
  const cx = f.reduce((a, p) => a + p[0], 0) / f.length;
  const cy = f.reduce((a, p) => a + p[1], 0) / f.length;
  const at = f.map(([x, y]): Pt => [cx + (x - cx) * by, cy + (y - cy) * by]);
  return `${at
    .map((p, i) => {
      const q = at[(i + 1) % at.length]!;
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      // Straight out from this side: the corners are given clockwise, so out is to the left of the way we walk.
      const [ox, oy] = [((q[1] - p[1]) / d) * r, (-(q[0] - p[0]) / d) * r];
      return `${i ? `A${r} ${r} 0 0 1 ` : "M"}${(p[0] + ox).toFixed(2)} ${(p[1] + oy).toFixed(2)}L${(q[0] + ox).toFixed(2)} ${(q[1] + oy).toFixed(2)}`;
    })
    .join("")}Z`;
};
const HULL = [P(0, 0, 1), P(1, 0, 1), P(1, 0, 0), P(1, 1, 0), P(0, 1, 0), P(0, 1, 1)];
const SEAM = pts(...HULL);
const BODY = soft(0.91, HULL);
const TOP = softPath(0.8, 1.3, [P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1)]);
const LEFT = soft(0.8, [P(0, 1, 1), P(1, 1, 1), P(1, 1, 0), P(0, 1, 0)]);
const RIGHT = soft(0.8, [P(1, 0, 1), P(1, 1, 1), P(1, 1, 0), P(1, 0, 0)]);
const SHINE = `M${P(0.17, 0.72, 1).join(" ")}L${P(0.17, 0.19, 1).join(" ")}L${P(0.52, 0.19, 1).join(" ")}`;

/** The shading of the three faces, in the hue it is put in. `id` tells several hues in one drawing apart. */
export function CubePaint({ id, className, style }: { id: string; className?: string; style?: CSSProperties }) {
  return (
    <defs className={className} style={style}>
      <linearGradient id={`${id}-t`} x1="0.2" y1="0" x2="0.7" y2="1">
        <stop offset="0" className={c.t1} />
        <stop offset="1" className={c.t2} />
      </linearGradient>
      <linearGradient id={`${id}-l`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" className={c.l1} />
        <stop offset="1" className={c.l2} />
      </linearGradient>
      <linearGradient id={`${id}-r`} x1="1" y1="0" x2="0.6" y2="1">
        <stop offset="0" className={c.r1} />
        <stop offset="1" className={c.r2} />
      </linearGradient>
    </defs>
  );
}

/** `left` and `right` give those two faces another <CubePaint> than the top. */
export function Cube({ x, y, z, id, left = id, right = id, className, style, children }: { x: number; y: number; z: number; id: string; left?: string; right?: string; className?: string; style?: CSSProperties; children?: ReactNode }) {
  const [ox, oy] = P(x, y, z);
  const [l, r] = [`url(#${left}-l)`, `url(#${right}-r)`];
  return (
    <g transform={`translate(${ox} ${oy})`}>
      <g className={className} style={style}>
        <polygon points={SEAM} className={c.seam} />
        <polygon points={BODY} className={c.edge} />
        <g strokeWidth="2.6" strokeLinejoin="round">
          <polygon points={RIGHT} fill={r} stroke={r} />
          <polygon points={LEFT} fill={l} stroke={l} />
        </g>
        <path d={TOP} className={c.top} />
        <path d={TOP} fill={`url(#${id}-t)`} />
        <path d={SHINE} className={c.shine} />
        {children}
      </g>
    </g>
  );
}

/** Every cube of a height map, back to front, so nearer ones cover those behind. */
export function cubesOf(h: readonly (readonly number[])[]): [number, number, number][] {
  const out: [number, number, number][] = [];
  h.forEach((row, y) => row.forEach((v, x) => Array.from({ length: v }, (_, z) => out.push([x, y, z]))));
  return out.sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]) || a[2] - b[2]);
}

/** The plate they stand on: n x m squares on a thick slab, with an edge `rim` wide. */
export function Plate({ n, m = n, rim = 0.32, children }: { n: number; m?: number; rim?: number; children?: ReactNode }) {
  const [a, b, d, e] = [P(-rim, -rim, 0), P(n + rim, -rim, 0), P(n + rim, m + rim, 0), P(-rim, m + rim, 0)];
  const down = (p: Pt): Pt => [p[0], p[1] + 9];
  return (
    <g strokeLinejoin="round">
      <polygon points={pts(...[a, b, d, e].map((p): Pt => [p[0], p[1] + 22]))} className={c.under} />
      <polygon points={pts(e, d, down(d), down(e))} className={c.plateL} />
      <polygon points={pts(d, b, down(b), down(d))} className={c.plateR} />
      <polygon points={pts(a, b, d, e)} className={c.plate} />
      <g className={c.squares}>
        {Array.from({ length: n * m }, (_, i) => {
          const [x, y] = [i % n, Math.floor(i / n)];
          return <polygon key={i} points={pts(P(x + 0.05, y + 0.05, 0), P(x + 0.95, y + 0.05, 0), P(x + 0.95, y + 0.95, 0), P(x + 0.05, y + 0.95, 0))} />;
        })}
      </g>
      {children}
    </g>
  );
}

/** The shadow a height map throws over the plate, away from the lamp. Put it between the plate and the cubes. */
export function Shade({ h }: { h: readonly (readonly number[])[] }) {
  return (
    <g className={c.cast}>
      {h.flatMap((row, y) =>
        row.map((v, x) => {
          if (!v) return null;
          const far = 0.16 + v * 0.2;
          return <polygon key={`${x}-${y}`} points={pts(P(x + 1, y, 0), P(x + 1 + far, y + 0.12, 0), P(x + 1 + far, y + 1.06, 0), P(x + 0.6, y + 1.06, 0), P(x + 0.4, y + 1, 0), P(x + 1, y + 1, 0))} />;
        }),
      )}
    </g>
  );
}

export { c as cubeStyles };
