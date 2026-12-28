import { type Knot, slotX } from "./logic";
import s from "./Tangle.module.css";

/** Where the ropes run on a board of w by h pixels: from the rail at the top down to the exits. */
export function measure(knot: Pick<Knot, "slots" | "strands">, w: number, h: number) {
  const big = w >= 600;
  const layers = knot.slots.length - 1;
  const exit = big ? 68 : 52;
  const rail = big ? 44 : 34;
  const top = rail + (big ? 34 : 26);
  const bottom = h - exit - (big ? 44 : 34);
  // As thick as there is room for, so ropes side by side never touch.
  const wide = Math.min(26, w * 0.056, ((w * 0.76) / (knot.strands - 1)) * 0.38, ((bottom - top) / layers) * 0.36);
  return { big, w, h, layers, exit, rail, top, bottom, wide };
}
export type Room = ReturnType<typeof measure>;

/** One rope: the same S-curves as in the rules (strandPath), stretched over the room there is. */
export function ropePath(knot: Pick<Knot, "slots" | "strands">, strand: number, m: Room): string {
  const f = (v: number) => Math.round(v * 10) / 10;
  const x = (layer: number) => f((slotX(knot.slots[layer]![strand]!, knot.strands) / 100) * m.w);
  let d = `M${x(0)} ${m.rail} V${m.top}`;
  for (let l = 1; l <= m.layers; l++) {
    const y0 = m.top + ((m.bottom - m.top) * (l - 1)) / m.layers;
    const y1 = m.top + ((m.bottom - m.top) * l) / m.layers;
    const mid = f((y0 + y1) / 2);
    d += ` C${x(l - 1)} ${mid} ${x(l)} ${mid} ${x(l)} ${f(y1)}`;
  }
  return `${d} V${f(m.h - m.exit + 6)}`;
}

/** A rope as on the cover: a deep edge, the rope, and light along its left side. Every rope is the same until one is traced in gold. */
export function Rope({ d, wide, gold }: { d: string; wide: number; gold?: boolean }) {
  return (
    <g className={gold ? s.gold : s.rope} fill="none" strokeLinecap="round">
      <path d={d} pathLength={gold ? 1 : undefined} className={s.edge} strokeWidth={wide} />
      <path d={d} pathLength={gold ? 1 : undefined} className={s.body} strokeWidth={wide * 0.7} />
      <path d={d} pathLength={gold ? 1 : undefined} className={s.shine} strokeWidth={wide * 0.16} transform={`translate(${-wide * 0.14} 0)`} />
    </g>
  );
}

/** The rail the ropes hang from, and the one lit peg. */
export function Rail({ knot, m, lit }: { knot: Knot; m: Room; lit: boolean }) {
  const at = (slot: number) => (slotX(slot, knot.strands) / 100) * m.w;
  const r = m.big ? 15 : 12;
  const x0 = at(0) - r * 2.4;
  const long = at(knot.strands - 1) + r * 2.4 - x0;
  return (
    <>
      <rect x={x0} y={m.rail - r + 5} width={long} height={r * 2} rx={r} className={s.railEdge} />
      <rect x={x0} y={m.rail - r} width={long} height={r * 2} rx={r} className={s.rail} />
      <rect x={x0 + r} y={m.rail - r * 0.72} width={long - r * 2} height={r * 0.28} rx={r * 0.14} className={s.railShine} />
      {Array.from({ length: knot.strands }, (_, i) => i !== knot.start && <circle key={i} cx={at(i)} cy={m.rail} r={r * 0.52} className={s.peg} />)}
      <g transform={`translate(${at(knot.start)} ${m.rail})`}>
        {lit && <circle r={r * 1.7} className={s.halo} />}
        <g className={s.rays} data-lit={lit || undefined}>
          {[-90, -52, -128, -14, -166].map((a, i) => (
            <path key={a} transform={`rotate(${a})`} d={`M${r * 1.5} 0 H${r * (i % 2 ? 2 : 2.3)}`} strokeWidth={r * 0.26} />
          ))}
        </g>
        <circle r={r * 1.12} fill="#a34a00" />
        <circle r={r * 0.94} fill="#ffb91f" />
        <circle r={r * 0.42} cx={-r * 0.24} cy={-r * 0.28} fill="#fff1c4" />
      </g>
    </>
  );
}
