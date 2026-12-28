import { type CSSProperties, useId, useMemo } from "react";
import { regionPath } from "@/games/kit/grid-outline";
import { AI, START, YOU } from "./logic";
import s from "./Spill.module.css";

/*
 * What the board is made of, in units of one square: loose tiles in six colours, each with its own small shape, and the
 * two pools that grow over them. Light parts are flat fills in SVG: phones that force dark pages leave those alone.
 */
export type Who = "you" | "ai";
type Point = readonly [number, number];
const n3 = (v: number) => +v.toFixed(3);

/** A square with round corners. */
const box = (x: number, y: number, w: number, h: number, r: number) =>
  `M${n3(x + r)} ${n3(y)}h${n3(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${n3(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}h${n3(2 * r - w)}a${r} ${r} 0 0 1 ${-r} ${-r}v${n3(2 * r - h)}a${r} ${r} 0 0 1 ${r} ${-r}z`;

const round = (n: number, radius: (i: number) => number): Point[] =>
  Array.from({ length: n }, (_, i) => [Math.sin((i / n) * 2 * Math.PI) * radius(i), -Math.cos((i / n) * 2 * Math.PI) * radius(i)]);
/** One shape per colour: disc, triangle, square, diamond, plus, star. */
const SHAPES: Point[][] = [
  round(24, () => 0.18),
  [[0, -0.2], [0.21, 0.16], [-0.21, 0.16]],
  [[-0.16, -0.16], [0.16, -0.16], [0.16, 0.16], [-0.16, 0.16]],
  [[0, -0.23], [0.2, 0], [0, 0.23], [-0.2, 0]],
  [[-0.065, -0.2], [0.065, -0.2], [0.065, -0.065], [0.2, -0.065], [0.2, 0.065], [0.065, 0.065], [0.065, 0.2], [-0.065, 0.2], [-0.065, 0.065], [-0.2, 0.065], [-0.2, -0.065], [-0.065, -0.065]],
  round(10, (i) => (i % 2 ? 0.115 : 0.24)),
];
const shape = (k: number, [x, y]: Point) => `M${SHAPES[k]!.map(([dx, dy]) => `${n3(x + 0.5 + dx)} ${n3(y + 0.45 + dy)}`).join("L")}Z`;

/** All loose tiles of one colour. Six of these are the whole board, which never changes: the pools cover what they take. */
function Kind({ k, at }: { k: number; at: Point[] }) {
  const all = (part: (p: Point) => string) => at.map(part).join("");
  return (
    <g className={s.kind} data-k={k}>
      <path d={all(([x, y]) => box(x + 0.045, y + 0.13, 0.91, 0.86, 0.21))} className={s.lo} />
      <path d={all(([x, y]) => box(x + 0.045, y + 0.02, 0.91, 0.86, 0.21))} className={s.top} />
      <path d={all((p) => shape(k, p))} className={s.shape} />
      <path d={all(([x, y]) => `M${n3(x + 0.13)} ${n3(y + 0.27)}a.15 .15 0 0 1 .15 -.15h.44a.15 .15 0 0 1 .15 .15`)} className={s.lit} />
    </g>
  );
}

const place = (i: number, columns: number): Point => [i % columns, Math.floor(i / columns)];

/** Rocks nobody can take: blocks in the board's own blue, down in a hollow. */
function Rocks({ at }: { at: Point[] }) {
  const all = (d: string) => at.map(([x, y]) => d.replace(/([ML ])(-?[\d.]+) (-?[\d.]+)/g, (_, c, px, py) => `${c}${n3(x + +px)} ${n3(y + +py)}`)).join("");
  return (
    <g>
      <path d={at.map(([x, y]) => box(x + 0.045, y + 0.02, 0.91, 0.96, 0.21)).join("")} className={s.hollow} />
      <path d={all("M0.14 0.62L0.25 0.3L0.5 0.15L0.77 0.27L0.87 0.6L0.72 0.84L0.3 0.85Z")} className={s.rockMid} />
      <path d={all("M0.25 0.3L0.5 0.15L0.77 0.27L0.6 0.46L0.36 0.48Z")} className={s.rockTop} />
      <path d={all("M0.6 0.46L0.77 0.27L0.87 0.6L0.72 0.84L0.56 0.72Z")} className={s.rockLo} />
    </g>
  );
}

export function Tiles({ colours, columns }: { colours: readonly number[]; columns: number }) {
  const at = (k: number) => colours.flatMap((c, i) => (c === k ? [place(i, columns)] : []));
  return (
    <>
      <Rocks at={at(-1)} />
      {SHAPES.map((_, k) => (
        <Kind key={k} k={k} at={at(k)} />
      ))}
    </>
  );
}

/** Broad waves in a lighter tone, right across the board; a pool shows the part it covers. */
const SWELLS = Array.from({ length: 6 }, (_, i) => {
  const y = 0.55 + i * 2.05;
  const x = i % 2 ? -1.6 : -0.4;
  return `M${x} ${n3(y)}q.8 -.42 1.6 0t1.6 0 1.6 0 1.6 0 1.6 0 1.6 0 1.6 0 1.6 0v.72q-.8 .42 -1.6 0t-1.6 0 -1.6 0 -1.6 0 -1.6 0 -1.6 0 -1.6 0 -1.6 0z`;
}).join("");

interface PoolProps {
  side: Who;
  colour: number;
  owner: readonly number[];
  columns: number;
  /** The square it wells up in. Without one the pool shows its colour's shape instead (counters and buttons). */
  spring?: number;
  /** How far a ring of foam runs, in squares. */
  swell?: number;
}

/** A pool: every square of one side in one piece, with a bright rim, white for you and pink for the computer. */
export function PoolShape({ side, colour, owner, columns, spring, swell }: PoolProps) {
  const clip = `spill${useId().replace(/\W/g, "")}`;
  const code = side === "you" ? YOU : AI;
  const [rim, body, waves] = useMemo(
    () => [
      regionPath(columns, owner, code, 0.02, 0.36, 0.2),
      regionPath(columns, owner, code, 0.125, 0.26, 0.3),
      owner.map((o, i) => (o === code && ((i % columns) * 3 + Math.floor(i / columns) * 5) % 7 === 1 ? `M${n3((i % columns) + 0.2)} ${n3(Math.floor(i / columns) + 0.48)}q.16 -.16 .32 0t.32 0` : "")).join(""),
    ],
    [columns, owner, code],
  );
  const [x, y] = place(spring ?? 0, columns);
  const loose = spring === undefined;
  return (
    <g className={s.kind} data-k={colour} data-side={side}>
      <clipPath id={clip}>
        <path d={body} />
      </clipPath>
      <path d={rim} transform="translate(0 0.16)" className={s.lo} />
      <path d={rim} className={s.rim} />
      <path d={body} className={s.hi} />
      <g clipPath={`url(#${clip})`}>
        <path d={body} transform="translate(0 0.075)" className={s.top} />
        {loose ? (
          <path d={shape(colour, [0, 0.03])} className={s.shape} />
        ) : (
          <>
            <path d={SWELLS} className={s.swells} />
            <path d={waves} className={s.waves} />
            <g transform={`translate(${x + 0.5} ${y + 0.5})`}>
              <circle r="0.265" className={s.spring} />
              <circle r="0.1" className={s.springDot} />
              {swell !== undefined && <circle r="0" className={s.foam} style={{ "--r": `${swell}px` } as CSSProperties} />}
            </g>
          </>
        )}
      </g>
    </g>
  );
}

/** One square of a pool, for the counters and the buttons. */
export function PoolMark({ side, colour, className }: { side: Who; colour: number; className?: string }) {
  return (
    <svg viewBox="-0.02 -0.02 1.04 1.18" className={className} aria-hidden>
      <PoolShape side={side} colour={colour} owner={[side === "you" ? YOU : AI]} columns={1} />
    </svg>
  );
}

/** One loose tile, for the buttons. */
export function TileMark({ colour, className }: { colour: number; className?: string }) {
  return (
    <svg viewBox="-0.02 -0.02 1.04 1.18" className={className} aria-hidden>
      <Kind k={colour} at={[[0, 0]]} />
    </svg>
  );
}

/** A drop that jumps where the flood takes a square. */
export function Drop({ colour, x, y, delay, lean }: { colour: number; x: number; y: number; delay: number; lean: number }) {
  return (
    <g transform={`translate(${x + 0.5} ${y + 0.4})`} className={s.kind} data-k={colour}>
      <g className={s.drop} style={{ animationDelay: `${delay}ms`, "--lean": `${lean}px` } as CSSProperties}>
        <path d="M0 -0.36C0.14 -0.14 0.24 -0.02 0.24 0.12A0.24 0.24 0 0 1 -0.24 0.12C-0.24 -0.02 -0.14 -0.14 0 -0.36Z" className={s.dropBody} />
        <path d="M-0.12 0.11A0.12 0.12 0 0 0 0 0.24" className={s.dropGlint} />
      </g>
    </g>
  );
}

/** How far square `i` lies from the corner a side started in, in squares. */
export function fromSpring(i: number, side: typeof YOU | typeof AI, columns: number) {
  const [x, y] = place(i, columns);
  const [sx, sy] = place(START[side], columns);
  return Math.hypot(x - sx, y - sy);
}
