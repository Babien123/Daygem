"use client";

import type { CSSProperties, PointerEvent } from "react";
import { type HueId, HUES } from "@/components/play/palette";
import { RANKS } from "./logic";
import s from "./Wheel.module.css";

/** The drawing is 300 × 300 with the hub in the middle. */
const C = 150;
const STEP = 360 / 7;
/** A slice's corners are rounded by drawing it this much too small and then with a stroke this wide on each side. */
const ROUND = 6;
const OUTER = 127;
const INNER = 53;
const RING = 141;

const at = (deg: number, r: number) => `${(C + Math.sin((deg * Math.PI) / 180) * r).toFixed(2)} ${(C - Math.cos((deg * Math.PI) / 180) * r).toFixed(2)}`;
/** The slice at the top. The gaps between slices are the same width all the way in. */
const slice = (() => {
  const edge = (r: number) => STEP / 2 - (Math.asin((ROUND + 2.6) / r) * 180) / Math.PI;
  const far = OUTER - ROUND;
  const near = INNER + ROUND;
  return `M${at(-edge(far), far)}A${far} ${far} 0 0 1 ${at(edge(far), far)}L${at(edge(near), near)}A${near} ${near} 0 0 0 ${at(-edge(near), near)}Z`;
})();
const shine = `M${at(-17, OUTER - 5)}A${OUTER - 5} ${OUTER - 5} 0 0 1 ${at(17, OUTER - 5)}`;
const hex = (r: number) => `M${[0, 60, 120, 180, 240, 300].map((d) => at(d, r)).join("L")}Z`;
/** How far along the ring each rank stands. The last one fills it. */
const last = RANKS[RANKS.length - 1]!.at;

interface Props {
  outer: readonly string[];
  centre: string;
  /** order[k] is the outer letter in slot k + 1. */
  order: readonly number[];
  turns: number;
  path: readonly number[];
  hue: (letter: string) => HueId;
  /** Share of all the points found so far. */
  part: number;
  disabled: boolean;
  onTap: (slot: number) => void;
}

/** The prize wheel: seven slices round a gold hub, inside a ring that fills up toward the highest rank. */
export function Disc({ outer, centre, order, turns, path, hue, part, disabled, onTap }: Props) {
  const press = (slot: number) => ({
    type: "button" as const,
    disabled,
    "data-used": path.includes(slot) || undefined,
    onPointerDown: (e: PointerEvent) => {
      e.preventDefault();
      onTap(slot);
    },
    onClick: (e: { detail: number }) => {
      if (e.detail === 0) onTap(slot);
    },
  });
  /** Changes each time the letter is tapped, so the flash plays again. */
  const taps = (slot: number) => path.filter((x) => x === slot).length;
  const full = Math.min(1, part / last);

  return (
    <div className={s.disc} data-off={disabled || undefined}>
      <svg className={s.rim} viewBox="0 0 300 300" aria-hidden>
        <defs>
          {outer.map((ch) => {
            const c = HUES[hue(ch)];
            return (
              <radialGradient key={ch} id={`wheel-${hue(ch)}`} gradientUnits="userSpaceOnUse" cx={C} cy={C} r={OUTER}>
                <stop offset="0.38" stopColor={c.b} />
                <stop offset="0.8" stopColor={c.a} />
                <stop offset="1" stopColor={c.a} />
              </radialGradient>
            );
          })}
          <linearGradient id="wheel-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffc94e" />
            <stop offset="0.45" stopColor="#ffb02e" />
            <stop offset="1" stopColor="#e2640c" />
          </linearGradient>
        </defs>
        <circle cx={C} cy={C + 7} r="148" style={{ fill: "var(--room-lo)" }} />
        <circle cx={C} cy={C} r="148" style={{ fill: "var(--room-a)" }} />
        <circle cx={C} cy={C} r="146" style={{ fill: "var(--room)" }} />
        <circle cx={C} cy={C} r={RING} fill="none" strokeWidth="9" style={{ stroke: "var(--room-lo)" }} />
        <circle className={s.fill} cx={C} cy={C} r={RING} pathLength="100" fill="none" stroke="#ffc63a" strokeWidth="6" strokeLinecap="round" strokeDasharray="100 100" strokeDashoffset={100 - Math.max(0.01, full) * 100} transform={`rotate(-90 ${C} ${C})`} />
        {RANKS.slice(1, -1).map((r) => (
          <path key={r.name} d="M0-7.5L6 0L0 7.5L-6 0Z" transform={`translate(${at((r.at / last) * 360, RING)}) rotate(${(r.at / last) * 360})`} fill={part >= r.at ? "#fff3c4" : "#5fae34"} stroke={part >= r.at ? "#e88a10" : "#1c5212"} strokeWidth="2" />
        ))}
        <circle cx={C} cy={C} r="133" style={{ fill: "var(--room-lo)" }} />
      </svg>

      {order.map((o, i) => {
        const angle = i * STEP;
        const ch = outer[o]!;
        const c = HUES[hue(ch)];
        return (
          <button
            key={o}
            className={s.slice}
            data-letter={ch}
            {...press(i + 1)}
            style={{ zIndex: 10 - Math.round(Math.cos((angle * Math.PI) / 180) * 5), "--a": `${angle + turns * 360}deg`, "--x": Math.sin((angle * Math.PI) / 180).toFixed(3), "--y": (-Math.cos((angle * Math.PI) / 180)).toFixed(3) } as CSSProperties}
          >
            <svg viewBox="0 0 300 300" aria-hidden>
              <g transform="translate(0 7)">
                <path className={s.turn} d={slice} fill={c.lo} stroke={c.lo} strokeWidth={ROUND * 2} strokeLinejoin="round" />
              </g>
              <g className={s.face}>
                <path className={`${s.turn} ${s.ring}`} d={slice} fill="none" stroke="#ffd45a" strokeWidth={ROUND * 2 + 7} strokeLinejoin="round" />
                <path className={s.turn} d={slice} fill={`url(#wheel-${hue(ch)})`} stroke={`url(#wheel-${hue(ch)})`} strokeWidth={ROUND * 2} strokeLinejoin="round" />
                <path className={s.turn} d={shine} fill="none" stroke={`rgb(${c.tint})`} strokeWidth="2.4" strokeLinecap="round" />
                {taps(i + 1) > 0 && <path key={taps(i + 1)} className={`${s.turn} ${s.flash}`} d={slice} fill="#fff" stroke="#fff" strokeWidth={ROUND * 2} strokeLinejoin="round" />}
                <g className={s.spell}>
                  <text x={C} y={C + 2.6} fill={c.lo}>
                    {ch}
                  </text>
                  <text x={C} y={C} fill="#fff">
                    {ch}
                  </text>
                </g>
              </g>
            </svg>
          </button>
        );
      })}

      <button className={`${s.slice} ${s.hub}`} data-letter={centre} {...press(0)} style={{ zIndex: 20 }}>
        <svg viewBox="0 0 300 300" aria-hidden>
          <path d={hex(41)} transform="translate(0 8)" fill="#8a3404" stroke="#8a3404" strokeWidth="6" strokeLinejoin="round" />
          <g className={s.face}>
            <path className={s.ring} d={hex(41)} fill="none" stroke="#fff3c4" strokeWidth="13" strokeLinejoin="round" />
            <path d={hex(41)} fill="url(#wheel-gold)" stroke="url(#wheel-gold)" strokeWidth="6" strokeLinejoin="round" />
            <path d={hex(31)} fill="#fff" opacity="0.2" />
            <path d={`M${at(300, 42)}L${at(0, 42)}L${at(0, 31)}L${at(300, 31)}Z`} fill="#fff" opacity="0.45" />
            {taps(0) > 0 && <path key={taps(0)} className={s.flash} d={hex(41)} fill="#fff" stroke="#fff" strokeWidth="6" strokeLinejoin="round" />}
            <text x={C} y={C + 2.8} fill="#8a3404">
              {centre}
            </text>
            <text x={C} y={C} fill="#fff">
              {centre}
            </text>
          </g>
        </svg>
      </button>
    </div>
  );
}
