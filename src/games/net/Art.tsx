import type { CSSProperties } from "react";
import { HUES, type HueId } from "@/components/play/palette";
import { apply, type Vec, vkey } from "@/games/kit/spatial-cube";
import { COLOURS, foldFaces, type Net, oriented, pose, type Shown, type Square } from "./logic";
import s from "./Net.module.css";

/** Colour faces: six toy colours, each with a mark that looks the same any way round (so only colour and position matter). */
const FACES: { a: string; b: string; ink: string }[] = [
  ...(["ice", "gold"] as HueId[]).map((h) => ({ a: HUES[h].a, b: HUES[h].b, ink: HUES[h].lo })),
  { a: "#fff6ea", b: "#ffd9c4", ink: "#c0573a" },
  ...(["violet", "green", "pink"] as HueId[]).map((h) => ({ a: HUES[h].a, b: HUES[h].b, ink: HUES[h].lo })),
];
/** Letter faces are cream paper with ruby print, as on the cover. */
const PAPER = { a: "#fff6ea", b: "#ffdccb", ink: "#c3154a" };

/** Letters drawn as strokes in a 10 x 10 box, so they sit on a face like print. */
const LETTER_PATHS = [
  "M3.2 8.2 V1.8 H7.2 M3.2 5 H6.4", // F
  "M3 8.2 V1.8 H5.6 Q7.4 1.8 7.4 3.6 Q7.4 5.3 5.6 5.3 H3 M5.4 5.3 L7.5 8.2", // R
  "M7.4 3 Q6.6 1.8 5 1.8 Q2.6 1.8 2.6 5 Q2.6 8.2 5 8.2 Q7.4 8.2 7.4 5.6 V5.2 H5.4", // G
  "M6.4 1.8 V6.2 Q6.4 8.2 4.6 8.2 Q3 8.2 2.8 6.6", // J
  "M3.4 1.8 V8.2 H7.2", // L
  "M3.2 8.2 V1.8 H5.6 Q7.4 1.8 7.4 3.7 Q7.4 5.6 5.6 5.6 H3.2", // P
];

/** A symbol's mark, in a unit square centred on the origin. */
function Mark({ sym, ink }: { sym: number; ink: string }) {
  if (oriented(sym)) return <path d={LETTER_PATHS[sym - COLOURS]} transform="scale(0.1) translate(-5 -5)" fill="none" stroke={ink} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />;
  const line = { fill: "none", stroke: ink, strokeWidth: 0.1, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  switch (sym) {
    case 0:
      return <circle r="0.19" fill={ink} />;
    case 1:
      return <circle r="0.21" {...line} />;
    case 2:
      return <path d="M-0.22 0H0.22M0 -0.22V0.22" {...line} strokeWidth={0.12} />;
    case 3:
      return <rect x="-0.17" y="-0.17" width="0.34" height="0.34" rx="0.05" fill={ink} />;
    case 4:
      return <path d="M-0.18 -0.18L0.18 0.18M0.18 -0.18L-0.18 0.18" {...line} strokeWidth={0.12} />;
    default:
      return <path d="M0 -0.24L0.24 0L0 0.24L-0.24 0Z" fill={ink} />;
  }
}

/** One printed square, in a unit square centred on the origin. `ring` marks a face you could see on the cube. */
function Face({ q, ring }: { q: Pick<Square, "sym" | "turn">; ring?: boolean }) {
  const c = oriented(q.sym) ? PAPER : FACES[q.sym]!;
  return (
    <>
      <rect x="-0.48" y="-0.48" width="0.96" height="0.96" rx="0.13" fill={c.b} />
      <rect x="-0.48" y="-0.48" width="0.96" height="0.9" rx="0.13" fill={c.a} />
      <path d="M-0.3 -0.4H0.3" stroke="#fff" strokeOpacity="0.8" strokeWidth="0.05" strokeLinecap="round" />
      <g transform={`rotate(${q.turn * 90})`}>
        <Mark sym={q.sym} ink={c.ink} />
      </g>
      {ring && <rect x="-0.45" y="-0.45" width="0.9" height="0.9" rx="0.12" className={s.ring} />}
    </>
  );
}

/** A flat net. `lit` squares get a ring (the three faces you see, after answering). */
export function NetSvg({ net, lit = [], className }: { net: Net; lit?: number[]; className?: string }) {
  const w = Math.max(...net.map((q) => q.x)) + 1;
  const h = Math.max(...net.map((q) => q.y)) + 1;
  return (
    <svg viewBox={`-0.05 -0.05 ${w + 0.1} ${h + 0.2}`} className={className} aria-hidden>
      {net.map((q, i) => (
        <rect key={`u${i}`} x={q.x + 0.02} y={q.y + 0.12} width="0.96" height="0.96" rx="0.13" className={s.under} />
      ))}
      {net.map((q, i) => (
        <g key={i} transform={`translate(${q.x + 0.5} ${q.y + 0.5})`}>
          <Face q={q} ring={lit.includes(i)} />
        </g>
      ))}
    </svg>
  );
}

/** Which side of its neighbour a square hangs on: where it lies, the edge it folds along, and how it goes when folded. */
const HINGE: Record<string, CSSProperties & { "--fold": string }> = {
  "1,0": { left: "100%", transformOrigin: "0 50%", "--fold": "rotateY(90deg)" },
  "-1,0": { left: "-100%", transformOrigin: "100% 50%", "--fold": "rotateY(-90deg)" },
  "0,1": { top: "100%", transformOrigin: "50% 0", "--fold": "rotateX(-90deg)" },
  "0,-1": { top: "-100%", transformOrigin: "50% 100%", "--fold": "rotateX(90deg)" },
};

/**
 * The cube, really folded from its net: six squares hinged on each other. `open` lays it flat again, so the
 * answer explains itself. Shut, it stands the way the round shows it.
 */
export function FoldedNet({ net, shown, lit, open, scale }: { net: Net; shown: Shown[]; lit: number[]; open: boolean; scale: number }) {
  const d = pose(net, shown);
  const normals = foldFaces(net.map((q) => [q.x, q.y] as const)).map((n) => vkey(apply(d, n.split(",").map(Number) as unknown as Vec)));
  const root = net[0]!;
  const xs = net.map((q) => q.x);
  const ys = net.map((q) => q.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2 - root.x;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2 - root.y;
  // Every square hangs on the one nearest the first square.
  const kids = new Map<number, number[]>();
  const seen = new Set([0]);
  const queue = [0];
  for (const i of queue)
    net.forEach((q, j) => {
      if (seen.has(j) || Math.abs(q.x - net[i]!.x) + Math.abs(q.y - net[i]!.y) !== 1) return;
      seen.add(j);
      queue.push(j);
      kids.set(i, [...(kids.get(i) ?? []), j]);
    });
  const square = (i: number, from: number | null, depth: number) => {
    const q = net[i]!;
    const hinge = from === null ? undefined : HINGE[`${q.x - net[from]!.x},${q.y - net[from]!.y}`];
    return (
      <div key={i} className={s.square} data-hinged={hinge ? true : undefined} style={{ ...hinge, "--depth": depth } as CSSProperties}>
        <svg viewBox="-0.5 -0.5 1 1" className={s.print}>
          <Face q={q} ring={open && lit.includes(i)} />
          <rect x="-0.5" y="-0.5" width="1" height="1" rx="0.13" className={s.shade} data-side={normals[i]} />
        </svg>
        <span className={s.inside} />
        {(kids.get(i) ?? []).map((j) => square(j, i, depth + 1))}
      </div>
    );
  };
  return (
    <div className={s.cube} data-open={open || undefined} role="img" aria-label="A cube with three faces showing">
      <span className={s.shadow} />
      <div
        className={s.camera}
        style={{
          transform: open
            ? `scale(${scale.toFixed(3)}) translate(calc(var(--s) * ${-cx}), calc(var(--s) * ${-cy}))`
            : `rotateX(60deg) rotateZ(45deg) matrix3d(${d.map((v) => `${v.join(",")},0`).join(",")},0,0,0,1) translateZ(calc(var(--s) / 2))`,
        }}
      >
        {square(0, null, 0)}
      </div>
    </div>
  );
}
