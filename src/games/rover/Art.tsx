import type { CSSProperties } from "react";
import type { Dir, Move } from "./logic";
import s from "./Rover.module.css";

/** The rover from above, nose up. Its lamps shine the way it faces. */
export function RoverIcon({ dir }: { dir: Dir }) {
  return (
    <svg viewBox="-50 -50 100 100" className={s.roverSvg} style={{ transform: `rotate(${dir * 90}deg)` }} aria-hidden>
      <path d="M-15 -36L-34 -84H34L15 -36Z" className={s.lamps} />
      {[-1, 1].map((side) =>
        [-22, 1, 24].map((y) => (
          <g key={`${side}${y}`} transform={`translate(${side * 29} ${y})`}>
            <rect x="-7.5" y="-10" width="15" height="20" rx="5.5" className={s.wheel} />
            <path d="M-4 -4.5H4M-4 0.5H4M-4 5.5H4" className={s.tread} />
          </g>
        )),
      )}
      <path d="M0 -46L17 -27H-17Z" className={s.nose} />
      <rect x="-23" y="-31" width="46" height="66" rx="13" className={s.body} />
      <rect x="-16" y="-3" width="32" height="30" rx="6" className={s.panel} />
      <path d="M0 -3V27M-16 7H16M-16 17H16" className={s.cellLines} />
      <circle cx="0" cy="-17" r="9" className={s.eyeRim} />
      <circle cx="0" cy="-17" r="5.5" className={s.eye} />
      <circle cx="-2" cy="-19" r="1.8" fill="#fff" />
    </svg>
  );
}

const ARROW: Record<Move["kind"], string> = {
  F: "M20 34V8M9 18L20 7L31 18",
  L: "M29 34V20A6 6 0 0 0 23 14H8M17 5L8 14L17 23",
  R: "M11 34V20A6 6 0 0 1 17 14H32M23 5L32 14L23 23",
  U: "M30 34V17A10 10 0 0 0 10 17V31M2 23L10 32L18 23",
};

export function OrderArrow({ kind }: { kind: Move["kind"] }) {
  return (
    <svg viewBox="0 0 40 40" className={s.arrow} aria-hidden>
      <path d={ARROW[kind]} />
    </svg>
  );
}

/** Where a route begins: the pad it landed on. */
export function Pad({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 100 100" className={className} style={style} aria-hidden>
      <circle cx="50" cy="50" r="43" className={s.padEdge} />
      <circle cx="50" cy="50" r="33" className={s.padMid} />
      <path d="M50 12V24M50 76V88M12 50H24M76 50H88" className={s.padMarks} />
    </svg>
  );
}

/** Where it ends: a flag. */
export function Flag({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 100 100" className={className} style={style} aria-hidden>
      <ellipse cx="38" cy="86" rx="20" ry="6" className={s.flagFoot} />
      <path d="M38 86V16" className={s.pole} />
      <path d="M41 16C54 8 64 26 84 18V50C64 58 54 40 41 48Z" className={s.cloth} />
    </svg>
  );
}

/** Craters in the ground, always the same for one round. Only scenery. */
export function Craters({ size, seed }: { size: number; seed: number }) {
  let x = seed * 7919 + 17;
  const roll = (n: number) => {
    x = (x * 16807) % 2147483647;
    return x % n;
  };
  const holes = Array.from({ length: size }, () => ({ x: roll(size) + 0.28 + roll(45) / 100, y: roll(size) + 0.28 + roll(45) / 100, r: 0.09 + roll(13) / 100 }));
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className={s.craters} aria-hidden>
      {holes.map((h, i) => (
        <g key={i} transform={`translate(${h.x} ${h.y}) scale(${h.r})`}>
          <ellipse rx="1.18" ry="1.08" cy="0.12" className={s.craterRim} />
          <ellipse rx="1" ry="0.9" className={s.crater} />
          <ellipse rx="0.7" ry="0.56" cy="0.22" className={s.craterFloor} />
        </g>
      ))}
    </svg>
  );
}
