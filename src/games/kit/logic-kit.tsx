"use client";

import { type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { formatTime } from "./logic-score";
import { sumPoints } from "./scoring";
import k from "./logic-kit.module.css";

/** Shared styles for the logic puzzles' footers and buttons. */
export const logicKit = k;

/**
 * Runs a fixed list of puzzles: which one is showing, the results so far, and finishing
 * exactly once. Render each puzzle as a child keyed by `index` so its board state resets cleanly.
 */
export function usePuzzleRun<R extends RoundOutcome>(count: number, onFinish: GameViewProps["onFinish"]) {
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<R[]>([]);
  const ref = useRef<R[]>([]);
  const gameStart = useRef<number | null>(null);
  const finished = useRef(false);
  useEffect(() => {
    gameStart.current ??= performance.now();
  }, []);
  const record = useCallback((r: R) => {
    ref.current = [...ref.current, r];
    setResults(ref.current);
  }, []);
  const next = useCallback(() => {
    if (index + 1 < count) {
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = ref.current;
    onFinish({
      score: sumPoints(all),
      rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
      durationMs: Math.round(performance.now() - (gameStart.current ?? performance.now())),
    });
  }, [index, count, onFinish]);
  // wins: for GameHud, which is mounted anew with every puzzle and would forget its gold gems.
  return { index, results, record, next, total: sumPoints(results), wins: results.map((r) => r.points > 0), last: index + 1 >= count };
}

/**
 * What stands under the board stays as tall as it was while you played, so the board doesn't jump in the very moment
 * a puzzle is over. Put the ref on the .side.
 */
export function useSteady(over: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const tall = useRef(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!over) {
      const seen = new ResizeObserver(() => {
        tall.current = el.offsetHeight;
      });
      seen.observe(el);
      return () => seen.disconnect();
    }
    const wide = window.innerWidth;
    const free = () => {
      if (window.innerWidth !== wide) el.style.minHeight = "";
    };
    el.style.minHeight = `${tall.current}px`;
    window.addEventListener("resize", free);
    return () => {
      window.removeEventListener("resize", free);
      el.style.minHeight = "";
    };
  }, [over]);
  return ref;
}

/** True once `ms` have passed since mount (e.g. to offer "Give up"). */
export function useAfter(ms: number) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setOn(true), ms);
    return () => window.clearTimeout(id);
  }, [ms]);
  return on;
}

/** A running clock (mm:ss) that stops when `stopped`. */
export function useClock(stopped: boolean) {
  const start = useRef(0);
  const [now, setNow] = useState(0);
  useEffect(() => {
    start.current = performance.now();
  }, []);
  useEffect(() => {
    if (stopped) return;
    const id = window.setInterval(() => setNow(Math.max(0, performance.now() - start.current)), 250);
    return () => window.clearInterval(id);
  }, [stopped]);
  const elapsed = useCallback(() => Math.max(0, performance.now() - start.current), []);
  return { shownMs: now, elapsed };
}

/** Time since the puzzle was opened. Nothing redraws for it: the clock that shows it is SpeedClock. */
export function useElapsed() {
  const start = useRef(0);
  useEffect(() => {
    start.current = performance.now();
  }, []);
  return useCallback(() => Math.max(0, performance.now() - start.current), []);
}

/** The speed bonus running out, with the time on it. It ticks by itself, so the board beside it never redraws. `stoppedAt` = solved. */
export function SpeedClock({ ms, elapsed, stoppedAt }: { ms: number; elapsed: () => number; stoppedAt?: number }) {
  const [now, setNow] = useState(0);
  const done = stoppedAt !== undefined;
  useEffect(() => {
    if (done) return;
    const id = window.setInterval(() => setNow(elapsed()), 250);
    return () => window.clearInterval(id);
  }, [done, elapsed]);
  return (
    <SpeedMeter
      ms={ms}
      frozen={done}
      label={
        <>
          <span className={k.meterWord}>Speed bonus </span>
          {formatTime(stoppedAt ?? now)}
        </>
      }
    />
  );
}

/** A thin bar that drains over the puzzle's par time: the speed bonus running out. Freezes when solved. */
export function SpeedMeter({ ms, frozen, label = "Speed bonus" }: { ms: number; frozen: boolean; label?: ReactNode }) {
  return (
    <div className={k.meter} data-frozen={frozen || undefined}>
      <span className={k.meterLabel}>{label}</span>
      <span className={k.meterTrack} aria-hidden>
        <span className={k.meterFill} style={{ animationDuration: `${ms}ms` }} />
      </span>
    </div>
  );
}

const SPARKS = Array.from({ length: 14 }, (_, i) => i);

/**
 * The solve celebration laid over a board: a bright flash, an expanding ring, a burst of
 * gem-coloured sparks and a big word. Parent must be `position: relative`.
 */
export function SolveBurst({ word = "Solved", tone = "good" }: { word?: string; tone?: "good" | "perfect" | "miss" }) {
  return (
    <div className={k.burst} data-tone={tone} aria-hidden>
      <span className={k.flash} />
      <span className={k.ring} />
      <span className={k.ring2} />
      {tone !== "miss" &&
        SPARKS.map((i) => (
          <span
            key={i}
            className={k.spark}
            style={{ ["--a" as string]: `${(i / SPARKS.length) * 360 + (i % 2) * 11}deg`, ["--d" as string]: `${i % 3 === 0 ? 46 : i % 3 === 1 ? 38 : 30}%`, animationDelay: `${(i % 4) * 30}ms` }}
          />
        ))}
      <span className={k.word} style={{ ["--n" as string]: word.length }}>{word}</span>
    </div>
  );
}
