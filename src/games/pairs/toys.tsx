import { type CSSProperties, type ReactNode, useId } from "react";
import type { GlyphColour, GlyphShape } from "@/games/kit/memory-glyphs";
import s from "./toys.module.css";

/*
 * What the memory games have in common (Pairs, Seen It, Snapshot, Spin and more):
 *   Toy        a symbol as a thick, shiny piece, like the ones on the covers
 *   Sticker    a drawn thing (a key, a cup of coffee) with a white edge, for use inside an SVG
 *   BigTitle   the big words over a board between rounds ("Level 4", "+120")
 * And in toys.module.css: .cream, the light card a symbol lies on.
 */

/** Light above, deep below, and the thick edge under it. The seven stay easy to tell apart on every board. */
export type ToyColour = GlyphColour | "white" | "plain";
const PAINT: Record<ToyColour, readonly [string, string, string]> = {
  red: ["#ff7d90", "#d9163f", "#850a2a"],
  orange: ["#ffae4a", "#ee5a0a", "#8f3104"],
  yellow: ["#ffe45c", "#f5a50a", "#995406"],
  green: ["#5cebaa", "#0a9a5c", "#045434"],
  blue: ["#6cbcff", "#1b60e8", "#0f3094"],
  purple: ["#bb9bff", "#6834df", "#371596"],
  pink: ["#ff9ad2", "#dd2c8d", "#80104f"],
  white: ["#ffffff", "#b9c8ee", "#5f74b0"],
  /** A shape whose colour is not the point: carved wood. */
  plain: ["#c08a5e", "#7a4a26", "#432107"],
};

/** A closed outline with its corners rounded off by `r`. */
export function rounded(pts: readonly (readonly [number, number])[], r: number) {
  const n = pts.length;
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const [px, py] = pts[(i + n - 1) % n]!;
    const [x, y] = pts[i]!;
    const [qx, qy] = pts[(i + 1) % n]!;
    const a = Math.hypot(px - x, py - y);
    const b = Math.hypot(qx - x, qy - y);
    const ra = Math.min(r, a / 2);
    const rb = Math.min(r, b / 2);
    out.push(`${i ? "L" : "M"}${(x + ((px - x) / a) * ra).toFixed(1)} ${(y + ((py - y) / a) * ra).toFixed(1)} Q${x.toFixed(1)} ${y.toFixed(1)} ${(x + ((qx - x) / b) * rb).toFixed(1)} ${(y + ((qy - y) / b) * rb).toFixed(1)}`);
  }
  return `${out.join(" ")} Z`;
}
const ring = (n: number, r: number, cy = 50, inner?: number) =>
  Array.from({ length: inner ? n * 2 : n }, (_, i) => {
    const a = ((-90 + (360 / (inner ? n * 2 : n)) * i) * Math.PI) / 180;
    const rr = inner && i % 2 ? inner : r;
    return [50 + rr * Math.cos(a), cy + rr * Math.sin(a)] as const;
  });

const SHAPES: Record<GlyphShape, string> = {
  circle: "M50 11 A39 39 0 1 1 49.9 11 Z",
  square: rounded([[15, 15], [85, 15], [85, 85], [15, 85]], 15),
  triangle: rounded([[50, 5], [95, 83], [5, 83]], 15),
  star: rounded(ring(5, 49, 55, 21.5), 7),
  heart: "M50 88 C20 66 7 50 10 32 C13 14 38 8 50 28 C62 8 87 14 90 32 C93 50 80 66 50 88 Z",
  diamond: rounded([[50, 4], [90, 50], [50, 96], [10, 50]], 11),
  hexagon: rounded(ring(6, 45), 11),
  moon: "M47 10 A40 40 0 1 0 86 64 Q88 59 82 60 A31 31 0 0 1 49 17 Q52 10 47 10 Z",
  bolt: rounded([[64, 3], [17, 56], [44, 56], [34, 97], [84, 40], [56, 40]], 7),
  plus: rounded([[35, 10], [65, 10], [65, 35], [90, 35], [90, 65], [65, 65], [65, 90], [35, 90], [35, 65], [10, 65], [10, 35], [35, 35]], 9),
  drop: "M50 5 C52 5 54 7 56 10 C68 28 84 45 84 62 A34 34 0 0 1 16 62 C16 45 32 28 44 10 C46 7 48 5 50 5 Z",
  ring: "M50 10 A40 40 0 1 1 49.9 10 Z M50 32 A18 18 0 1 0 50.1 32 Z",
};

/** A symbol as a toy: a thick piece with a lit rim, in a 100 x 100 box plus the edge under it. */
export function Toy({ shape, colour, className, style }: { shape: GlyphShape; colour: ToyColour; className?: string; style?: CSSProperties }) {
  const id = useId();
  const [light, deep, edge] = PAINT[colour];
  const d = SHAPES[shape];
  return (
    <svg viewBox="0 0 100 106" className={`${s.toy} ${className ?? ""}`} style={style} aria-hidden>
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="0.92" stopColor={deep} />
        </linearGradient>
        <linearGradient id={`${id}r`} gradientUnits="userSpaceOnUse" x1="0" y1="6" x2="0" y2="94">
          <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="0.45" stopColor={light} stopOpacity="0.75" />
          <stop offset="1" stopColor={edge} stopOpacity="0.55" />
        </linearGradient>
        <clipPath id={`${id}c`}>
          <path d={d} clipRule="evenodd" />
        </clipPath>
      </defs>
      <path d={d} transform="translate(0 9)" fill={edge} fillRule="evenodd" />
      <path d={d} transform="translate(0 4.5)" fill={edge} fillRule="evenodd" />
      <path d={d} fill={`url(#${id}b)`} fillRule="evenodd" />
      <g clipPath={`url(#${id}c)`}>
        <ellipse cx="38" cy="20" rx="42" ry="24" transform="rotate(-18 38 20)" fill="#fff" opacity="0.26" />
        <path d={d} fill="none" stroke={`url(#${id}r)`} strokeWidth="13" />
      </g>
    </svg>
  );
}

/** A drawn thing in a 100 x 100 box. */
export interface Drawing {
  /** Light above, deep below. */
  paint: readonly [string, string];
  /** The outline, filled and stroked with one paint: drawn once as its shadow, once as the white edge and once in colour. */
  body: (paint: string, grow: number) => ReactNode;
  /** What lies on top: a lid, a face, a highlight. */
  top: ReactNode;
}

/** A drawing as a sticker: the white edge keeps it clear of whatever it lies on, dark or light. */
export function Sticker({ drawing, shadow }: { drawing: Drawing; shadow: string }) {
  const id = useId();
  return (
    <g>
      <defs>
        {/* In the drawing's own space, not the shape's: a gradient along a straight line has no height and would not show. */}
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="8" x2="0" y2="94">
          <stop offset="0" stopColor={drawing.paint[0]} />
          <stop offset="1" stopColor={drawing.paint[1]} />
        </linearGradient>
      </defs>
      <g transform="translate(0 7)">{drawing.body(shadow, 13)}</g>
      {drawing.body("#ffffff", 13)}
      {drawing.body(`url(#${id})`, 0)}
      {drawing.top}
    </g>
  );
}

/** Big words over a board. They fly in, and with `ms` (how long they stay) they lift off again at the end. */
export function BigTitle({ children, sub, won, ms }: { children: ReactNode; sub?: ReactNode; won?: boolean; ms?: number }) {
  return (
    <div className={s.title} data-won={won || undefined} data-leaves={ms ? "" : undefined} style={ms ? ({ "--ms": `${ms}ms` } as CSSProperties) : undefined}>
      <b>{children}</b>
      {sub && <span>{sub}</span>}
    </div>
  );
}
