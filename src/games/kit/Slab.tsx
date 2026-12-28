"use client";

import { type CSSProperties, type ReactNode, useId, useMemo } from "react";
import { HUES, type HueId, paint } from "@/components/play/palette";
import { useSize } from "./useSize";
import s from "./Slab.module.css";

/** A hue, or what a piece came to: its colours follow the game's right, wrong and close. */
export type Tone = HueId | "good" | "bad" | "near" | "hero" | "room";

/**
 * A shape cut out of something thick, like the countries on the covers: lit along its edge, with a solid side and a
 * shadow under it. Goes inside any <svg>. `u` is how many of the svg's units one screen pixel is, `depth` the thickness
 * in pixels. The top face lies exactly on the path; the side hangs below it.
 */
export function Slab({ d, u, hue, depth = 8, turn, className = "" }: { d: string; u: number; hue: Tone; depth?: number; turn?: CSSProperties; className?: string }) {
  const id = useId();
  const own = hue in HUES ? paint(hue as HueId) : undefined;
  const layers = Math.max(1, Math.ceil(depth / 3));
  const down = (px: number) => `translate(0 ${(px * u).toFixed(3)})`;
  // Each layer turns on its own, so the side stays below however the shape lies.
  const lies = turn ? { className: s.turn, style: turn } : undefined;
  return (
    <g className={`${s.slab} ${className}`} style={own} data-tone={own ? undefined : hue}>
      <defs>
        <linearGradient id={`${id}f`} x1="0.1" y1="0" x2="0.6" y2="1">
          <stop offset="0" className={s.a} />
          <stop offset="1" className={s.b} />
        </linearGradient>
        {/* The faint slanted stripes the covers have. */}
        <pattern id={`${id}s`} width={26 * u} height={26 * u} patternUnits="userSpaceOnUse" patternTransform="rotate(24)">
          <rect width={9 * u} height={26 * u} className={s.stripe} />
        </pattern>
      </defs>
      <g className={s.cast} transform={down(depth * 1.9)}>
        <path d={d} {...lies} />
      </g>
      {Array.from({ length: layers }, (_, i) => (
        <g key={i} className={s.side} transform={down((depth * (layers - i)) / layers)}>
          <path d={d} {...lies} />
        </g>
      ))}
      <g className={s.top}>
        <path d={d} fill={`url(#${id}f)`} {...lies} />
      </g>
      <path d={d} fill={`url(#${id}s)`} {...lies} />
    </g>
  );
}

/**
 * One slab in a picture of its own, as big as fits its box. `box` is [x0, y0, x1, y1] of the path. Position it with
 * `className`: the svg takes the size it is given.
 */
export function SlabView({ d, box: [x0, y0, x1, y1], hue, depth = 9, pad = 0.05, square = false, turn, className = "", children, ...rest }: {
  d: string;
  box: readonly [number, number, number, number];
  hue: Tone;
  depth?: number;
  /** Air round the shape, as a part of its longest side. */
  pad?: number;
  /** Room for the shape however it is turned. */
  square?: boolean;
  /** How the shape lies: a CSS transform round its middle. Changes glide. */
  turn?: string;
  className?: string;
  children?: (u: number) => ReactNode;
  role?: string;
  "aria-label"?: string;
  "aria-hidden"?: boolean;
} & Record<`data-${string}`, unknown>) {
  const [ref, size] = useSize();
  const view = useMemo(() => {
    const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
    const half = Math.hypot(x1 - x0, y1 - y0) / 2;
    const [w, h] = square ? [half * 2, half * 2] : [x1 - x0, y1 - y0];
    const air = Math.max(w, h) * pad;
    return { x: cx - w / 2 - air, y: cy - h / 2 - air, w: w + air * 2, h: h + air * 2, cx, cy };
  }, [x0, y0, x1, y1, pad, square]);
  const u = Math.max(view.w / (size.w || 240), view.h / Math.max(1, (size.h || 240) - depth * 1.6));
  const lies = useMemo(() => (turn ? { transform: turn, transformOrigin: `${view.cx}px ${view.cy}px` } : undefined), [turn, view]);
  return (
    <svg {...rest} ref={ref} viewBox={`${view.x} ${view.y} ${view.w} ${view.h + depth * 1.6 * u}`} className={`${s.view} ${className}`}>
      <Slab d={d} u={u} hue={hue} depth={depth} turn={lies} />
      {children?.(u)}
    </svg>
  );
}
