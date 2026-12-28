"use client";

import { useEffect, useRef, useState } from "react";
import s from "./observation-fx.module.css";

/*
 * Shared bits for the observation sprints: a draining clock with time penalties,
 * floating "+120" gains and a burst of sparks where a find landed.
 */

/** Time left as the clock shows it, in tenths of a second. */
export const clockStep = (ms: number) => Math.ceil(Math.max(0, ms) / 100) * 100;

/** A countdown that runs on rAF. `penalize` takes time off; `onOut` fires once when it hits 0. */
export function useSprintClock(totalMs: number, running: boolean, onOut: () => void) {
  const [left, setLeft] = useState(totalMs);
  const deadline = useRef(0);
  const out = useRef(onOut);
  useEffect(() => {
    out.current = onOut;
  });
  const started = useRef(false);
  const fired = useRef(false);
  useEffect(() => {
    if (!running) return;
    if (!started.current) {
      started.current = true;
      deadline.current = performance.now() + totalMs;
    }
    let raf = 0;
    const tick = () => {
      const t = Math.max(0, deadline.current - performance.now());
      // Ten steps a second: the bar glides between them, and the game isn't drawn again every frame.
      setLeft(clockStep(t));
      if (t <= 0) {
        if (!fired.current) {
          fired.current = true;
          out.current();
        }
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, totalMs]);
  return {
    left,
    penalize(ms: number) {
      deadline.current -= ms;
    },
    /** Add time back (e.g. a clear bonus). */
    bonus(ms: number) {
      deadline.current += ms;
    },
  };
}

export function SprintClock({ left, total, flash }: { left: number; total: number; flash?: { text: string; n: number; good?: boolean } | null }) {
  const secs = Math.ceil(left / 1000);
  return (
    <div className={s.clock} data-low={(secs <= 10 && left > 0) || undefined} data-testid="sprint-clock">
      <span className={s.bar} style={{ transform: `translateX(${(Math.max(0, Math.min(1, left / total)) - 1) * 100}%)` }} />
      <span className={`${s.secs} num`}>{secs}s</span>
      {flash && (
        <span key={flash.n} className={s.flash} data-good={flash.good || undefined}>
          {flash.text}
        </span>
      )}
    </div>
  );
}

/** "+120" rising from a point, given in % of the parent (which must be position: relative). */
export function FloatGain({ x, y, text, tone = "good" }: { x: number; y: number; text: string; tone?: "good" | "bad" | "big" }) {
  return (
    <span className={s.gain} data-tone={tone} style={{ left: `${x}%`, top: `${y}%` }} aria-hidden>
      {text}
    </span>
  );
}

const SPARKS = Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2);

/** A ring and a few sparks flying out from a point (in % of the parent). */
export function Burst({ x, y, color = "#ffc845", size = 1 }: { x: number; y: number; color?: string; size?: number }) {
  return (
    <span className={s.burst} style={{ left: `${x}%`, top: `${y}%`, ["--c" as string]: color, ["--k" as string]: size }} aria-hidden>
      <span className={s.ring} />
      {SPARKS.map((a, i) => (
        <span key={i} className={s.spark} style={{ ["--dx" as string]: `${Math.cos(a) * 46}px`, ["--dy" as string]: `${Math.sin(a) * 46}px`, animationDelay: `${(i % 3) * 18}ms` }} />
      ))}
    </span>
  );
}

/** A combo chip ("4 in a row · × 1.4") that pops each time it grows. */
export function ComboChip({ streak, mult }: { streak: number; mult: number }) {
  if (streak < 2) return null;
  return (
    <span key={streak} className={s.combo} data-hot={mult >= 1.5 || undefined}>
      {streak} in a row · × {mult.toFixed(1)}
    </span>
  );
}
