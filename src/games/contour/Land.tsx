import type { CSSProperties } from "react";
import s from "./Contour.module.css";

type Pt = { x: number; y: number };

const CLOUD = "M-30 9H31a10 10 0 0 0 1-20a14.500 14.500 0 0 0-21-8a18.500 18.500 0 0 0-34 6a11.500 11.500 0 0 0-7 22Z";
/** Pines on the ground in front: how far across and down, how tall. The same on every card, so they say nothing about the tune. */
const PINES = [
  [0.055, 0.945, 0.15],
  [0.135, 0.93, 0.1],
  [0.44, 0.965, 0.08],
  [0.8, 0.93, 0.09],
  [0.885, 0.925, 0.14],
] as const;
const pine = (x: number, y: number, t: number) => `M${x} ${y - t}l${t * 0.24} ${t * 0.4}h${-t * 0.1}l${t * 0.2} ${t * 0.34}h${-t * 0.26}v${t * 0.3}h${-t * 0.16}v${-t * 0.3}h${-t * 0.26}l${t * 0.2} ${-t * 0.34}h${-t * 0.1}Z`;

/** The fold under a note, between two slopes: a crooked line down to the ground. */
const fold = ({ x, y }: Pt, h: number, u: number, back = 0) => [`${x + u * 0.045 - back} ${y + (h - y) * 0.3}`, `${x - u * 0.025 - back} ${y + (h - y) * 0.62}`, `${x + u * 0.06 - back} ${h}`];

/** The sky over each card: day, night, dawn and sunset, always in that order. */
function Sky({ n, w, h, u }: { n: number; w: number; h: number; u: number }) {
  if (n === 1)
    return (
      <g className={s.orb} style={{ "--rise": `${u * 0.3}px` } as CSSProperties}>
        <path d={`M${w * 0.8} ${h * 0.09}a${u * 0.12} ${u * 0.12} 0 1 0 ${u * 0.1} ${u * 0.17}a${u * 0.1} ${u * 0.1} 0 0 1 ${-u * 0.1} ${-u * 0.17}Z`} className={s.sun} />
        {[
          [0.3, 0.12, 0.035],
          [0.52, 0.24, 0.025],
          [0.16, 0.36, 0.025],
        ].map(([x, y, r]) => (
          <path key={x} d={`M${w * x!} ${h * y! - u * r!}q0 ${u * r!} ${u * r!} ${u * r!}q${-u * r!} 0 ${-u * r!} ${u * r!}q0 ${-u * r!} ${-u * r!} ${-u * r!}q${u * r!} 0 ${u * r!} ${-u * r!}Z`} className={s.sun} />
        ))}
      </g>
    );
  // Day, dawn, sunset: a sun that stands lower and larger each time.
  const [x, y, r] = ([[0.78, 0.17, 0.095], [], [0.5, 0.2, 0.13], [0.3, 0.3, 0.19]] as const)[n] as readonly [number, number, number];
  return (
    <>
      <g className={s.orb} style={{ "--rise": `${u * 0.3}px` } as CSSProperties}>
        <circle cx={w * x} cy={h * y} r={u * r * 1.75} className={s.halo} />
        <circle cx={w * x} cy={h * y} r={u * r} className={s.sun} />
      </g>
      {n === 0 && <path d={CLOUD} transform={`translate(${w * 0.36} ${h * 0.17}) scale(${u * 0.0052})`} className={s.cloud} />}
      {n === 2 && <path d={CLOUD} transform={`translate(${w * 0.84} ${h * 0.14}) scale(${u * 0.0046})`} className={s.cloud} />}
      {n === 3 && <path d={CLOUD} transform={`translate(${w * 0.76} ${h * 0.13}) scale(${u * 0.005})`} className={s.cloud} />}
    </>
  );
}

/** The tune as a mountain ridge: slopes that climb lie in the light, those that fall in the shade, with snow on the tops. */
export function Land({ pts, n, w, h }: { pts: Pt[]; n: number; w: number; h: number }) {
  const u = Math.min(w, h);
  const last = pts.length - 1;
  // Out to the edges of the card the ground runs on downhill, on both sides of every tune.
  const ridge = [{ x: 0, y: pts[0]!.y + h * 0.07 }, ...pts, { x: w, y: pts[last]!.y + h * 0.07 }];
  return (
    <span className={s.land}>
      <svg viewBox={`0 0 ${w} ${h}`}>
        <Sky n={n} w={w} h={h} u={u} />
        <g className={s.ridge}>
          {ridge.slice(1).map((_, k) => {
            // From the right to the left, each slope a hair over the one before it, so no seam shows along the fold.
            const i = last + 1 - k;
            const [o, p] = [ridge[i]!, ridge[i + 1]!];
            const right = i > last ? [`${w} ${h}`] : fold(p, h, u);
            const left = i ? fold(o, h, u, 1).reverse() : [`0 ${h}`];
            return <path key={i} d={`M${o.x} ${o.y}L${[`${p.x} ${p.y}`, ...right, ...left].join("L")}Z`} className={s.slope} data-way={p.y < o.y ? "up" : p.y > o.y ? "down" : undefined} />;
          })}
          {pts.map((p, i) => {
            const [a, z] = [ridge[i]!, ridge[i + 2]!];
            if (a.y <= p.y || z.y <= p.y) return null;
            // Snow a little way down both sides of a top, with a torn lower edge.
            const t = u * 0.33;
            const [l, m] = [a, z].map((q) => Math.min(0.62, t / Math.hypot(q.x - p.x, q.y - p.y))) as [number, number];
            const [L, R] = [{ x: p.x + (a.x - p.x) * l, y: p.y + (a.y - p.y) * l }, { x: p.x + (z.x - p.x) * m, y: p.y + (z.y - p.y) * m }];
            const teeth = [`${p.x - (p.x - L.x) * 0.62} ${L.y - u * 0.03}`, `${p.x - (p.x - L.x) * 0.28} ${L.y + u * 0.035}`, `${p.x} ${(L.y + R.y) / 2 - u * 0.04}`, `${p.x + (R.x - p.x) * 0.4} ${R.y + u * 0.03}`, `${p.x + (R.x - p.x) * 0.68} ${R.y - u * 0.03}`];
            return <path key={`t${i}`} d={`M${p.x} ${p.y}L${L.x} ${L.y}L${teeth.join("L")}L${R.x} ${R.y}Z`} className={s.snow} />;
          })}
        </g>
        <path d={`M0 ${h}V${h * 0.93}C${w * 0.2} ${h * 0.86} ${w * 0.36} ${h * 0.97} ${w * 0.56} ${h * 0.94}S${w * 0.86} ${h * 0.87} ${w} ${h * 0.92}V${h}Z`} className={s.near} />
        <path d={PINES.map(([x, y, t]) => pine(w * x, h * y, u * t)).join("")} className={s.near} />
      </svg>
    </span>
  );
}
