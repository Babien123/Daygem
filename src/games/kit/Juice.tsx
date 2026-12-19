"use client";

import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import s from "./Juice.module.css";

/**
 * Small shared "juice" pieces for DOM games: a burst of sparks with a floating label,
 * and a hook that keeps a short list of bursts and clears each one after it has played.
 * Everything is CSS animation (no rAF), and it is skipped under prefers-reduced-motion
 * apart from the label, which still fades in so the information isn't lost.
 */

export interface Burst {
  id: number;
  /** position inside the positioned parent, in % */
  x: number;
  y: number;
  tone: "good" | "great" | "bad" | "accent";
  label?: string;
  /** number of sparks; 0 for label only */
  sparks?: number;
  /** spark travel in px */
  spread?: number;
}

const LIFE_MS = 900;

/** Keeps the last few bursts; each removes itself after it has played. */
export function useBursts(max = 8) {
  const [bursts, setBursts] = useState<Burst[]>([]);
  const nextId = useRef(0);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const add = useCallback(
    (b: Omit<Burst, "id">) => {
      const id = ++nextId.current;
      setBursts((list) => [...list.slice(-(max - 1)), { ...b, id }]);
      timers.current.push(window.setTimeout(() => setBursts((list) => list.filter((x) => x.id !== id)), LIFE_MS + 100));
    },
    [max],
  );
  return [bursts, add] as const;
}

/** Renders bursts inside a `position: relative` parent. */
export function Bursts({ bursts }: { bursts: Burst[] }) {
  return (
    <>
      {bursts.map((b) => (
        <span key={b.id} className={s.burst} data-tone={b.tone} style={{ left: `${b.x}%`, top: `${b.y}%` }} aria-hidden>
          <span className={s.ring} />
          {Array.from({ length: b.sparks ?? 10 }, (_, i) => {
            const n = b.sparks ?? 10;
            // Even spread with a fixed wobble per index, so it looks organic but never random-flickers on re-render.
            const angle = (360 / n) * i + ((i * 47) % 23) - 11;
            const dist = (b.spread ?? 54) * (0.7 + (((i * 31) % 10) / 10) * 0.5);
            return <span key={i} className={s.spark} style={{ "--a": `${angle}deg`, "--d": `${dist}px`, "--w": `${3 + ((i * 7) % 3)}px` } as CSSProperties} />;
          })}
          {b.label && <span className={s.label}>{b.label}</span>}
        </span>
      ))}
    </>
  );
}

/**
 * Combo meter: five pips that fill as a streak grows, with the multiplier beside them.
 * Hidden (but keeps its height) below two in a row so the layout never jumps.
 */
export function ComboMeter({ streak, multiplier, max = 5 }: { streak: number; multiplier: number; max?: number }) {
  const on = streak >= 2;
  const filled = Math.min(max, Math.max(0, streak - 1));
  return (
    <div className={s.combo} data-on={on || undefined} data-max={filled >= max || undefined} aria-live="polite">
      <span className={s.pips} aria-hidden>
        {Array.from({ length: max }, (_, i) => (
          <span key={i} className={s.pip} data-on={i < filled || undefined} />
        ))}
      </span>
      <span className={s.comboText}>
        {on ? (
          <>
            <b key={streak} className="num">{streak}</b> in a row · <span className="num">×{multiplier.toFixed(1)}</span>
          </>
        ) : (
          "Build a streak for a combo"
        )}
      </span>
    </div>
  );
}

/**
 * One burst of sparks at the centre of its (position: relative) parent, played once on mount.
 * Drop it inside an answer button when it is revealed as right.
 */
export function Spark({ tone = "good", sparks = 12, spread = 64 }: { tone?: Burst["tone"]; sparks?: number; spread?: number }) {
  return <Bursts bursts={[{ id: 0, x: 50, y: 50, tone, sparks, spread }]} />;
}
