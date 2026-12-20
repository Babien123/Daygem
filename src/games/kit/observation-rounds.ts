"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RoundOutcome } from "@/platform/types";
import { comboMultiplier, speedBonus, streakOf } from "./scoring";

/*
 * Shared round flow + scoring for the fixed-round observation games
 * (Tangle, Suspect, Stargaze, Kaleido, Shadow).
 *
 *   base   100 for a right answer
 *   speed  up to 150 more, steeply for fast answers, 0 at the end of the round's window
 *   combo  × 1.0 … × 1.5 for consecutive right answers
 */

export const OBS_BASE = 100;
export const OBS_SPEED_MAX = 150;

export interface ObsAnswer extends RoundOutcome {
  correct: boolean;
  base: number;
  bonus: number;
  multiplier: number;
  /** What the player chose (game specific), -1 for time out. */
  pick: number;
}

/** Points for one round. `streak`: right answers in a row before this one. */
export function scoreObs(correct: boolean, elapsedMs: number, windowMs: number, streak: number, pick = -1): ObsAnswer {
  if (!correct) return { correct: false, base: 0, bonus: 0, multiplier: 1, points: 0, quality: 0, pick };
  const bonus = speedBonus(elapsedMs, { max: OBS_SPEED_MAX, windowMs, fastestMs: Math.min(900, windowMs / 6), power: 1.6 });
  const multiplier = comboMultiplier(streak);
  const points = Math.round((OBS_BASE + bonus) * multiplier);
  return { correct: true, base: OBS_BASE, bonus, multiplier, points, quality: 0.3 + 0.7 * (bonus / OBS_SPEED_MAX), pick };
}

export const obsStreak = (list: readonly ObsAnswer[]) => streakOf(list, (a) => a.correct);

export type ObsPhase = "play" | "reveal";

/**
 * Fixed rounds with a time limit each. `answer(correct, pick)` ends the round; a timeout ends it as a miss.
 * After the reveal the next round starts by itself (longer pause after a miss so you can see why).
 * Round index and phase change together, so the old round never flashes for a frame.
 */
export function useObsRounds({
  rounds,
  roundMs,
  revealMs = 1500,
  missRevealMs = 2400,
  onFinish,
}: {
  rounds: number;
  roundMs: (index: number) => number;
  revealMs?: number;
  missRevealMs?: number;
  onFinish: (o: { score: number; rounds: RoundOutcome[]; durationMs: number; perfect?: boolean }) => void;
}) {
  const [state, setState] = useState<{ index: number; phase: ObsPhase }>({ index: 0, phase: "play" });
  const [answers, setAnswers] = useState<ObsAnswer[]>([]);
  const answersRef = useRef<ObsAnswer[]>([]);
  const stateRef = useRef(state);
  stateRef.current = state;
  const roundStart = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const finishRef = useRef(onFinish);
  const roundMsRef = useRef(roundMs);
  useEffect(() => {
    finishRef.current = onFinish;
    roundMsRef.current = roundMs;
  });

  const answer = useCallback((correct: boolean, pick = -1) => {
    const st = stateRef.current;
    if (st.phase !== "play" || finished.current) return null;
    const windowMs = roundMsRef.current(st.index);
    const out = scoreObs(correct, Math.max(0, performance.now() - roundStart.current), windowMs, obsStreak(answersRef.current), pick);
    answersRef.current = [...answersRef.current, out];
    setAnswers(answersRef.current);
    const next = { index: st.index, phase: "reveal" as const };
    stateRef.current = next;
    setState(next);
    return out;
  }, []);

  // Round clock: starts when a round starts; a timeout is a miss.
  const { index, phase } = state;
  useEffect(() => {
    if (phase !== "play") return;
    if (index === 0) gameStart.current = performance.now();
    roundStart.current = performance.now();
    const id = window.setTimeout(() => answer(false, -1), roundMsRef.current(index));
    return () => window.clearTimeout(id);
  }, [index, phase, answer]);

  // Reveal, then the next round or the end.
  useEffect(() => {
    if (phase !== "reveal") return;
    const last = answersRef.current[answersRef.current.length - 1];
    const id = window.setTimeout(
      () => {
        if (index + 1 < rounds) {
          const next = { index: index + 1, phase: "play" as const };
          stateRef.current = next;
          setState(next);
        } else if (!finished.current) {
          finished.current = true;
          const all = answersRef.current;
          finishRef.current({
            score: all.reduce((t, a) => t + a.points, 0),
            rounds: all.map(({ quality, points }) => ({ quality, points })),
            durationMs: Math.round(performance.now() - gameStart.current),
            perfect: all.every((a) => a.correct),
          });
        }
      },
      last?.correct ? revealMs : missRevealMs,
    );
    return () => window.clearTimeout(id);
  }, [phase, index, rounds, revealMs, missRevealMs]);

  const streak = obsStreak(answers);
  return {
    index,
    phase,
    answers,
    answer,
    streak,
    multiplier: comboMultiplier(streak),
    score: answers.reduce((t, a) => t + a.points, 0),
    last: phase === "reveal" ? answers[answers.length - 1] : undefined,
  };
}
