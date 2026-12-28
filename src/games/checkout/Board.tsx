"use client";

import { type PointerEvent, useRef } from "react";
import type { Dart, Ring } from "./logic";
import s from "./Checkout.module.css";

/*
 * The dartboard, drawn with roomier rings than a real one so every bed is a fair touch target.
 * Numbers run 1 to 20 clockwise from the top, so you can find them without knowing a real board.
 */
export const R = { bull: 8, outerBull: 17, innerSingle: 44, treble: 61, outerSingle: 68, double: 88, label: 93.6 };

/** A dart in the board, and the point where it stuck. */
export interface Thrown extends Dart {
  at: [number, number];
}

const rad = (deg: number) => ((deg - 90) * Math.PI) / 180;
const pt = (r: number, deg: number) => `${(r * Math.cos(rad(deg))).toFixed(2)} ${(r * Math.sin(rad(deg))).toFixed(2)}`;
const ring = (r: number) => `M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}Z`;

function sector(r0: number, r1: number, a0: number, a1: number) {
  return `M ${pt(r0, a0)} L ${pt(r1, a0)} A ${r1} ${r1} 0 0 1 ${pt(r1, a1)} L ${pt(r0, a1)} A ${r0} ${r0} 0 0 0 ${pt(r0, a0)} Z`;
}

/** The outline of a bed. Singles have two: the wide one inside the treble ring and the thin one outside it. */
function bedPath(d: Dart, outer = false): string {
  if (d.n === 25) return ring(d.ring === "D" ? R.bull : R.outerBull);
  const [r0, r1] = d.ring === "T" ? [R.innerSingle, R.treble] : d.ring === "D" ? [R.outerSingle, R.double] : outer ? [R.treble, R.outerSingle] : [R.outerBull, R.innerSingle];
  return sector(r0, r1, (d.n - 1) * 18 - 9, (d.n - 1) * 18 + 9);
}

const WIRES = Array.from({ length: 20 }, (_, i) => `M${pt(R.outerBull, i * 18 + 9)}L${pt(R.double, i * 18 + 9)}`).join("");

/** One dart, point first at 0,0. */
export function DartArt() {
  return (
    <g transform="rotate(-54)">
      <path d="M1 0H6" stroke="#fff4d8" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M17 0H23" stroke="#fff0cb" strokeWidth="1.5" />
      <rect x="5.5" y="-2" width="12.5" height="4" rx="1.7" fill="#ffb02a" />
      <path d="M8.5-2v4M10.7-2v4M12.9-2v4M15.1-2v4" stroke="#b25f07" strokeWidth=".7" />
      <path d="M6.5-1h10.5" stroke="#fff0c0" strokeWidth=".8" strokeLinecap="round" />
      <path d="M20.5 0 26-6.2h9.5L31.5 0Z" fill="#5fa4ff" />
      <path d="M20.5 0 26 6.2h9.5L31.5 0Z" fill="#2664ea" />
      <path d="M21 0h10.5" stroke="#d6e8ff" strokeWidth=".9" strokeLinecap="round" />
    </g>
  );
}

export function Board({ onThrow, disabled, darts, phase, show }: { onThrow: (d: Thrown) => void; disabled: boolean; darts: Thrown[]; phase: string; show?: Dart[] | null }) {
  const svg = useRef<SVGSVGElement>(null);
  const bed = (r: Ring, n: number, d: string, tone: string, label: string) => (
    <path
      key={d}
      d={d}
      className={s.bed}
      data-tone={tone}
      data-dart={`${r}${n}`}
      role="button"
      aria-label={label}
      aria-disabled={disabled || undefined}
      onPointerDown={(e: PointerEvent) => {
        if (disabled || (e.pointerType === "mouse" && e.button !== 0)) return;
        e.preventDefault();
        const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());
        onThrow({ ring: r, n, at: [p.x, p.y] });
      }}
    />
  );
  const last = darts.at(-1);
  return (
    <svg ref={svg} className={s.board} viewBox="-102 -100 204 208" data-disabled={disabled || undefined} data-phase={phase}>
      <circle cy="5" r="99" className={s.edge} />
      <circle r="99" className={s.rim} />
      <circle r="98" className={s.lip} />
      {Array.from({ length: 20 }, (_, i) => {
        const n = i + 1;
        const odd = i % 2;
        return (
          <g key={n}>
            {bed("S", n, bedPath({ ring: "S", n }), odd ? "cream" : "brick", `Single ${n}`)}
            {bed("T", n, bedPath({ ring: "T", n }), odd ? "red" : "green", `Treble ${n}, ${n * 3}`)}
            {bed("S", n, bedPath({ ring: "S", n }, true), odd ? "cream" : "brick", `Single ${n}`)}
            {bed("D", n, bedPath({ ring: "D", n }), odd ? "red" : "green", `Double ${n}, ${n * 2}`)}
            <text x={R.label * Math.cos(rad(i * 18))} y={R.label * Math.sin(rad(i * 18)) + 3.5} className={s.num} textAnchor="middle">
              {n}
            </text>
          </g>
        );
      })}
      {bed("S", 25, bedPath({ ring: "S", n: 25 }), "green", "Bull, 25")}
      {bed("D", 25, bedPath({ ring: "D", n: 25 }), "red", "Bullseye, 50")}
      <g className={s.wires}>
        <path d={WIRES} />
        {[R.bull, R.outerBull, R.innerSingle, R.treble, R.outerSingle, R.double].map((r) => (
          <circle key={r} r={r} />
        ))}
      </g>
      <ellipse cx="-34" cy="-44" rx="56" ry="38" transform="rotate(-38 -34 -44)" className={s.shine} />
      {last && <path key={darts.length} d={bedPath(last, Math.hypot(...last.at) > R.treble)} className={s.flash} data-tone={phase === "bust" ? "bad" : undefined} />}
      {show?.map((d, i) => (
        <path key={i} d={bedPath(d)} className={s.show} style={{ animationDelay: `${i * 160}ms` }} />
      ))}
      {darts.map((d, i) => (
        <g key={i} transform={`translate(${d.at[0].toFixed(2)} ${d.at[1].toFixed(2)})`} className={s.thrown}>
          <g className={s.dart} style={{ ["--i" as string]: i }}>
            <g className={s.shadow} transform="translate(3 4.5)">
              <path d="M0 0 11-15.2 14.9-20.9 11.8-23.7 20.6-33 24.6-26.1 18.8-18.6 14.3-17.1Z" />
            </g>
            <DartArt />
          </g>
        </g>
      ))}
    </svg>
  );
}
