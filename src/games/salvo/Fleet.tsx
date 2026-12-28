import type { ReactNode } from "react";
import type { Who } from "@/games/kit/DuelPieces";
import s from "./Salvo.module.css";

/*
 * What floats on the water. One square is 40 wide.
 * Light parts are flat fills in SVG: phones that force dark pages leave those alone.
 */

/** A toy warship seen from above, bow to the right, `size` squares long. */
export function Hull({ size, side }: { size: number; side: Who }) {
  const w = size * 40;
  const outline = (y: number) => `M9 ${8 + y}H${w - 22}Q${w - 7} ${11 + y} ${w - 2} ${20 + y}Q${w - 7} ${29 + y} ${w - 22} ${32 + y}H9Q3 ${32 + y} 3 ${25 + y}V${15 + y}Q3 ${8 + y} 9 ${8 + y}Z`;
  const deck = `M11 12.5H${w - 24}Q${w - 14} 14.5 ${w - 10} 20Q${w - 14} 25.5 ${w - 24} 27.5H11Q7.5 27.5 7.5 23.5V16.5Q7.5 12.5 11 12.5Z`;
  const gun = (x: number, long = 13) => (
    <g key={x}>
      <path d={`M${x} 17.6h${long}M${x} 22.4h${long}`} className={s.barrel} />
      <circle cx={x} cy="21.2" r="6" className={s.turretLo} />
      <circle cx={x} cy="20" r="6" className={s.turret} />
      <circle cx={x - 1} cy="19" r="2.6" className={s.turretLit} />
    </g>
  );
  const bridge = w / 2 - (size === 3 ? 2 : 6);
  return (
    <g data-side={side} className={s.hull}>
      <path d={outline(6)} className={s.wake} />
      <path d={outline(3.5)} className={s.side} />
      <path d={outline(0)} className={s.rail} />
      <path d={deck} className={s.deck} />
      <path d={`M12 14.5H${w - 26}Q${w - 19} 15.5 ${w - 16} 17.5H12Z`} className={s.deckLit} />
      {gun(w - 36)}
      {size > 2 && (
        <>
          <rect x={bridge - 10} y="14.5" width="20" height="13" rx="3.5" className={s.turretLo} />
          <rect x={bridge - 10} y="13" width="20" height="13" rx="3.5" className={s.rail} />
          <rect x={bridge + 2} y="15.6" width="5" height="7.6" rx="1.6" className={s.window} />
        </>
      )}
      {size > 3 && gun(w - 64, 12)}
      {gun(20, size > 2 ? 12 : 11)}
    </g>
  );
}

/** A ship on its own, lying down. */
export function Ship({ size, side, className }: { size: number; side: Who; className?: string }) {
  return (
    <svg viewBox={`0 0 ${size * 40} 40`} className={className} aria-hidden>
      <Hull size={size} side={side} />
    </svg>
  );
}

const Sprite = ({ className, children }: { className?: string; children: ReactNode }) => (
  <svg viewBox="0 0 40 40" className={`${s.sprite} ${className ?? ""}`} aria-hidden>
    {children}
  </svg>
);

/** A hit keeps burning. */
export function FlameShape() {
  return (
    <>
      <circle cx="20" cy="22" r="16" className={s.glow} />
      <g className={s.flame}>
        <path d="M20 3c2.5 7 11 11 11 20.500a11 11 0 0 1-22 0c0-5.5 3.5-8 4.5-12.5 2.5 1.8 3.5 4 3.6 6.5 2.4-3.5 4-8 2.9-14.500z" className={s.fire} />
        <path d="M20.5 15c1.5 3.6 5.5 5.4 5.5 10a6 6 0 0 1-12 0c0-2.8 1.9-4.2 2.6-6.5 1.3 1 1.8 2.1 1.9 3.4 1.3-1.9 2.2-4 2-6.900z" className={s.core} />
        <ellipse cx="20" cy="27" rx="2.8" ry="3.4" className={s.white} />
      </g>
    </>
  );
}

/** Rings on the water: nothing there. */
export function RingsShape() {
  return (
    <g className={s.rings}>
      <circle cx="20" cy="20" r="13.5" />
      <circle cx="20" cy="20" r="7.5" />
      <circle cx="20" cy="20" r="2.2" className={s.white} />
    </g>
  );
}

const star = (points: number, out: number, inn: number) =>
  Array.from({ length: points * 2 }, (_, k) => {
    // Every other ray is a little shorter, so it looks like a blast and not like a badge.
    const r = k % 2 ? inn : out * (k % 4 ? 0.8 : 1);
    const a = (Math.PI * k) / points;
    return `${k ? "L" : "M"}${(20 + Math.sin(a) * r).toFixed(1)} ${(20 - Math.cos(a) * r).toFixed(1)}`;
  }).join("") + "Z";
const BLAST = [star(9, 30, 13), star(9, 21, 10), star(9, 12, 6)] as const;

export function Hit({ fresh }: { fresh: boolean }) {
  return (
    <>
      <Sprite className={fresh ? s.lit : undefined}>
        <FlameShape />
      </Sprite>
      {fresh && (
        <Sprite className={s.blast}>
          <path d={BLAST[0]} className={s.fire} />
          <path d={BLAST[1]} className={s.core} />
          <path d={BLAST[2]} className={s.white} />
        </Sprite>
      )}
    </>
  );
}

export function Miss({ fresh }: { fresh: boolean }) {
  return (
    <>
      <Sprite className={fresh ? s.ripple : undefined}>
        <RingsShape />
      </Sprite>
      {fresh && (
        <Sprite className={s.spray}>
          <path d="M20 26c-3-6-2-12 0-18 2 6 3 12 0 18zM14 27c-5-3-7-7-8-12 4 3 8 6 8 12zM26 27c5-3 7-7 8-12-4 3-8 6-8 12z" className={s.white} />
          <circle cx="11" cy="10" r="1.8" className={s.white} />
          <circle cx="29" cy="9" r="2" className={s.white} />
        </Sprite>
      )}
    </>
  );
}

/** The waves, `n` squares each way. */
export function Waves({ n }: { n: number }) {
  const w = n * 40;
  const crests = Array.from({ length: n * 2 }, (_, k) => {
    const y = k * 20 + 12;
    return Array.from({ length: Math.ceil(n / 2) + 1 }, (_, j) => {
      const x = j * 84 - 30 + ((k * 37) % 50);
      const long = 9 + ((k * 5 + j * 3) % 3) * 3;
      return `M${x} ${y}q${long / 2} ${-5} ${long} 0t${long} 0`;
    }).join("");
  }).join("");
  return (
    <svg viewBox={`0 0 ${w} ${w}`} className={s.waves} aria-hidden>
      <path d={crests} />
    </svg>
  );
}
