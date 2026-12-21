"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { streakOf, sumPoints } from "./scoring";
import type { RoundOutcome } from "@/platform/types";

/**
 * Round flow shared by the newer spatial quiz games (Gears, Beam, Slice, Tangle): a fixed number of
 * rounds, each "ask" (timed) then "reveal" (until Next). The timeout always calls the latest callback
 * through a ref, index and phase change together (no reset effects), and onFinish runs exactly once.
 */
export interface QuizAnswer extends RoundOutcome {
  /** Kept the combo going (and counts toward a perfect run). */
  correct: boolean;
}

export function useQuizRounds<A extends QuizAnswer>({
  count,
  roundMs,
  onTimeout,
  onFinish,
}: {
  count: number;
  roundMs: (index: number) => number;
  /** Called once when an "ask" phase runs out of time. */
  onTimeout: () => void;
  onFinish: (outcome: { score: number; rounds: RoundOutcome[]; durationMs: number; perfect?: boolean }) => void;
}) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"ask" | "reveal">("ask");
  const [answers, setAnswers] = useState<A[]>([]);
  const answersRef = useRef<A[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const timeoutRef = useRef(onTimeout);
  timeoutRef.current = onTimeout;
  const ms = roundMs(index);

  useEffect(() => {
    if (phase !== "ask") return;
    const now = performance.now();
    if (index === 0 && !gameStart.current) gameStart.current = now;
    shownAt.current = now;
    const id = window.setTimeout(() => timeoutRef.current(), ms);
    return () => window.clearTimeout(id);
  }, [index, phase, ms]);

  /** Milliseconds since this round was shown. */
  const elapsed = useCallback(() => Math.max(0, performance.now() - shownAt.current), []);
  /** Consecutive kept rounds so far (before the one being scored). */
  const streak = useCallback(() => streakOf(answersRef.current, (a) => a.correct), []);

  const record = useCallback((a: A) => {
    if (answersRef.current.length > index) return;
    answersRef.current = [...answersRef.current, a];
    setAnswers(answersRef.current);
    setPhase("reveal");
  }, [index]);

  const next = useCallback(() => {
    if (answersRef.current.length <= index) return;
    if (index + 1 < count) {
      setIndex(index + 1);
      setPhase("ask");
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({
      perfect: all.every((a) => a.correct),
      score: sumPoints(all),
      rounds: all.map(({ quality, points }) => ({ quality, points })),
      durationMs: Math.round(performance.now() - gameStart.current),
    });
  }, [index, count, onFinish]);

  return { index, phase, answers, answer: phase === "reveal" ? answers[index] : undefined, record, next, elapsed, streak, ms, score: sumPoints(answers) };
}
