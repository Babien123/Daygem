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

/*
 * Phones that force dark pages repaint the light stops of a gradient black, but never a flat fill. So everything here is
 * filled flat with its lightest colour, and the shading on top fades from nothing to the deep one.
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

/** Where a marking sits so that it lands inside the outline. The middle, except for these. */
const MARK_AT: Partial<Record<GlyphShape, number>> = { triangle: 58, star: 55, heart: 43 };

export interface ToyProps {
  shape: GlyphShape;
  colour: ToyColour;
  /** A hole, a groove, or only the outline left. */
  mark?: "dot" | "stripe" | "hollow";
  /** A white edge round it, for a toy that lies on a colour close to its own. */
  outline?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** A symbol as a toy: a thick piece with a lit rim, in a 100 x 100 box plus the edge under it. */
export function Toy({ shape, colour, mark, outline, className, style }: ToyProps) {
  const id = useId();
  const [light, deep, edge] = PAINT[colour];
  // The rim goes from white to the light colour, or a shade deeper where that one is too light for a gradient.
  const rim = colour === "yellow" ? "#ffcb1f" : colour === "white" ? deep : light;
  const d = SHAPES[shape];
  const at = MARK_AT[shape] ?? 50;
  const hollow = mark === "hollow";
  // A hollow toy is a thick stroke with its outer half cut away, and it is thinner, so that its hole stays open.
  const depth = hollow ? 5 : 9;
  const body = (paint: string) =>
    hollow ? (
      <g clipPath={`url(#${id}c)`}>
        <path d={d} fill="none" stroke={paint} strokeWidth="23" />
      </g>
    ) : (
      <path d={d} fill={paint} fillRule="evenodd" />
    );
  return (
    <svg viewBox="0 0 100 106" className={`${s.toy} ${className ?? ""}`} style={style} aria-hidden>
      <defs>
        <linearGradient id={`${id}b`} gradientUnits="userSpaceOnUse" x1="0" y1="4" x2="0" y2="96">
          <stop offset="0" stopColor={deep} stopOpacity="0" />
          <stop offset="0.92" stopColor={deep} />
        </linearGradient>
        <linearGradient id={`${id}r`} gradientUnits="userSpaceOnUse" x1="0" y1="6" x2="0" y2="94">
          <stop offset="0" stopColor={rim} stopOpacity="0" />
          <stop offset="0.42" stopColor={rim} stopOpacity="0.86" />
          <stop offset="1" style={{ stopColor: `color-mix(in srgb, ${edge} 55%, ${deep})` }} />
        </linearGradient>
        <clipPath id={`${id}c`}>
          <path d={d} clipRule="evenodd" />
        </clipPath>
      </defs>
      {outline && [depth, 0].map((y) => <path key={y} d={d} transform={`translate(0 ${y})`} fill={hollow ? "none" : "#fff"} stroke="#fff" strokeWidth="11" strokeLinejoin="round" />)}
      <g transform={`translate(0 ${depth})`}>{body(edge)}</g>
      <g transform={`translate(0 ${depth / 2})`}>{body(edge)}</g>
      {body(light)}
      {body(`url(#${id}b)`)}
      <g clipPath={`url(#${id}c)`}>
        {!hollow && <ellipse cx="38" cy="20" rx="42" ry="24" transform="rotate(-18 38 20)" fill="#fff" opacity="0.26" />}
        {mark === "stripe" && <path d={`M0 ${at} H100`} stroke={edge} strokeWidth="18" />}
        {["#fff", `url(#${id}r)`].map((paint) => <path key={paint} d={d} fill="none" stroke={paint} strokeWidth={hollow ? 8 : 13} />)}
      </g>
      {mark === "dot" && (
        <>
          <circle cx="50" cy={at + 2.5} r="14.5" fill="#fff" opacity="0.55" />
          <circle cx="50" cy={at} r="14.5" fill={edge} />
        </>
      )}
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
          <stop offset="0" stopColor={drawing.paint[1]} stopOpacity="0" />
          <stop offset="1" stopColor={drawing.paint[1]} />
        </linearGradient>
      </defs>
      <g transform="translate(0 7)">{drawing.body(shadow, 13)}</g>
      {drawing.body("#ffffff", 13)}
      {drawing.body(drawing.paint[0], 0)}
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
