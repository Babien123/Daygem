"use client";

import type { Dart, Ring } from "./logic";
import s from "./Checkout.module.css";

/*
 * The dartboard, drawn with roomier rings than a real one so every bed is a fair touch target.
 * Numbers run 1 to 20 clockwise from the top, so you can find them without knowing a real board.
 */
export const R = { bull: 8, outerBull: 17, innerSingle: 44, treble: 61, outerSingle: 68, double: 88, label: 95 };

const rad = (deg: number) => ((deg - 90) * Math.PI) / 180;
const pt = (r: number, deg: number) => `${(r * Math.cos(rad(deg))).toFixed(2)} ${(r * Math.sin(rad(deg))).toFixed(2)}`;

function sector(r0: number, r1: number, a0: number, a1: number) {
  return `M ${pt(r0, a0)} L ${pt(r1, a0)} A ${r1} ${r1} 0 0 1 ${pt(r1, a1)} L ${pt(r0, a1)} A ${r0} ${r0} 0 0 0 ${pt(r0, a0)} Z`;
}

/** Centre of a bed, for drawing where a dart landed. */
export function bedCentre(d: Dart, k: number): [number, number] {
  if (d.n === 25) {
    const r = d.ring === "D" ? 3 : 12;
    const a = k * 120 + 30;
    return [r * Math.cos(rad(a)), r * Math.sin(rad(a))];
  }
  const mid = d.ring === "T" ? (R.innerSingle + R.treble) / 2 : d.ring === "D" ? (R.outerSingle + R.double) / 2 : (R.outerBull + R.innerSingle) / 2 + 4;
  const a = (d.n - 1) * 18 + (k - 1) * 4;
  return [mid * Math.cos(rad(a)), mid * Math.sin(rad(a))];
}

const id = (ring: Ring, n: number) => `${ring}${n}`;

export function Board({ onThrow, disabled, darts, hint }: { onThrow: (d: Dart) => void; disabled: boolean; darts: Dart[]; hint?: string | null }) {
  const bed = (ring: Ring, n: number, d: string, tone: string, label: string) => (
    <path
      key={`${ring}${n}${d.length}`}
      d={d}
      className={s.bed}
      data-tone={tone}
      data-dart={id(ring, n)}
      data-hint={hint === id(ring, n) || undefined}
      role="button"
      aria-label={label}
      aria-disabled={disabled || undefined}
      onPointerDown={(e) => {
        if (disabled || (e.pointerType === "mouse" && e.button !== 0)) return;
        e.preventDefault();
        onThrow({ ring, n });
      }}
    />
  );
  return (
    <svg className={s.board} viewBox="-100 -100 200 200" data-disabled={disabled || undefined}>
      <circle r="99" className={s.rim} />
      {Array.from({ length: 20 }, (_, i) => {
        const n = i + 1;
        const a0 = i * 18 - 9;
        const a1 = i * 18 + 9;
        const even = i % 2 === 0;
        return (
          <g key={n}>
            {bed("S", n, sector(R.outerBull, R.innerSingle, a0, a1), even ? "dark" : "light", `Single ${n}`)}
            {bed("T", n, sector(R.innerSingle, R.treble, a0, a1), even ? "gold" : "violet", `Treble ${n}, ${n * 3}`)}
            {bed("S", n, sector(R.treble, R.outerSingle, a0, a1), even ? "dark" : "light", `Single ${n}`)}
            {bed("D", n, sector(R.outerSingle, R.double, a0, a1), even ? "gold" : "violet", `Double ${n}, ${n * 2}`)}
            <text x={R.label * Math.cos(rad(i * 18))} y={R.label * Math.sin(rad(i * 18)) + 3} className={s.num} textAnchor="middle">
              {n}
            </text>
          </g>
        );
      })}
      <circle r={R.outerBull} className={s.bed} data-tone="violet" data-dart="S25" data-hint={hint === "S25" || undefined} role="button" aria-label="Bull, 25" onPointerDown={(e) => !disabled && (e.pointerType !== "mouse" || e.button === 0) && (e.preventDefault(), onThrow({ ring: "S", n: 25 }))} />
      <circle r={R.bull} className={s.bed} data-tone="gold" data-dart="D25" data-hint={hint === "D25" || undefined} role="button" aria-label="Bullseye, 50" onPointerDown={(e) => !disabled && (e.pointerType !== "mouse" || e.button === 0) && (e.preventDefault(), onThrow({ ring: "D", n: 25 }))} />
      {darts.map((d, k) => {
        const [x, y] = bedCentre(d, k);
        return (
          <g key={k} className={s.dart} style={{ transformOrigin: `${x}px ${y}px` }}>
            <circle cx={x} cy={y} r="5.2" fill="#0b0b0d" opacity="0.55" />
            <circle cx={x} cy={y} r="3.6" fill="#fff6d8" stroke="#0b0b0d" strokeWidth="1.2" />
          </g>
        );
      })}
    </svg>
  );
}
