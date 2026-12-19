import type { CSSProperties } from "react";
import s from "./ReactionFx.module.css";

/**
 * A burst of sparks flying out from a point (x, y in % of the positioned parent).
 * Mount it with a fresh key for every burst; it removes nothing itself, so keep only the last few.
 */
export function Sparks({ x, y, color, count = 10, spread = 64 }: { x: number; y: number; color: string; count?: number; spread?: number }) {
  return (
    <span className={s.sparks} style={{ left: `${x}%`, top: `${y}%` } as CSSProperties} aria-hidden>
      <span className={s.ring} style={{ borderColor: color, width: spread * 1.4, height: spread * 1.4 } as CSSProperties} />
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * 360 + (i % 2 ? 11 : -7);
        const d = spread * (i % 3 === 0 ? 1 : i % 3 === 1 ? 0.78 : 0.6);
        return <span key={i} className={s.spark} style={{ "--a": `${a}deg`, "--d": `${d}px`, background: color } as CSSProperties} />;
      })}
    </span>
  );
}

/** A floating "+120" (or any short text) that rises and fades. */
export function FloatText({ x, y, text, tone = "good" }: { x: number; y: number; text: string; tone?: "good" | "bad" | "gold" }) {
  return (
    <span className={s.float} data-tone={tone} style={{ left: `${x}%`, top: `${y}%` }} aria-hidden>
      {text}
    </span>
  );
}

/** Three (or n) little hearts, the ones lost greyed out. */
export function Lives({ left, total }: { left: number; total: number }) {
  return (
    <span className={s.lives} data-testid="lives" data-left={left}>
      {Array.from({ length: total }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" className={s.heart} data-lost={i >= left || undefined} aria-hidden>
          <path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.2 5.3 3.1 1.7-1.9 3.2-3.1 5.3-3.1 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z" />
        </svg>
      ))}
    </span>
  );
}

/** "×1.3" combo chip that pops when it grows. */
export function ComboChip({ streak, multiplier }: { streak: number; multiplier: number }) {
  return (
    <span className={s.combo} data-on={multiplier > 1 || undefined} key={streak > 1 ? streak : 0}>
      {multiplier > 1 ? `×${multiplier.toFixed(1)}` : "×1.0"}
      <small>{streak > 1 ? `${streak} in a row` : "combo"}</small>
    </span>
  );
}
