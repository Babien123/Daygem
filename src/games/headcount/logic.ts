import { createRng, type Rng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Headcount: four panels of scattered dots flash briefly. Pick the one with the most.
 * All content is generated from the seed; there is nothing to license or curate.
 */

export const ROUNDS = 6;
export const PANELS = 4;
/** Time after the panels hide during which you can still answer. */
export const ANSWER_WINDOW_MS = 4000;

export interface Dot {
  x: number; // 0..100
  y: number; // 0..100
  r: number; // radius in the same units
}

export interface Panel {
  count: number;
  dots: Dot[];
}

export interface Round {
  index: number;
  showMs: number;
  panels: Panel[];
  /** Index of the panel with the most dots. Unique by construction. */
  answer: number;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Scatter `count` non-overlapping dots inside a 100x100 box. */
function scatter(rng: Rng, count: number, baseR: number, jitter: number): Dot[] {
  const dots: Dot[] = [];
  const pad = 4;
  let attempts = 0;
  let r = baseR;
  while (dots.length < count) {
    attempts++;
    // If the box is too crowded, shrink slightly rather than loop forever.
    if (attempts > 4000) {
      r *= 0.92;
      attempts = 0;
    }
    const dr = r * (1 + rng.range(-jitter, jitter));
    const x = rng.range(pad + dr, 100 - pad - dr);
    const y = rng.range(pad + dr, 100 - pad - dr);
    const ok = dots.every((d) => {
      const min = d.r + dr + 1.6;
      return (d.x - x) ** 2 + (d.y - y) ** 2 >= min * min;
    });
    if (ok) dots.push({ x: round2(x), y: round2(y), r: round2(dr) });
  }
  return dots;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function createRounds(seed: string): Round[] {
  const rng = createRng(`headcount:${seed}`);
  const rounds: Round[] = [];
  for (let i = 0; i < ROUNDS; i++) {
    const t = i / (ROUNDS - 1); // 0 → 1 difficulty
    const max = rng.int(Math.round(lerp(8, 22, t)), Math.round(lerp(12, 34, t)));
    // Gap between the winner and the runner-up shrinks as rounds get harder.
    const gap = Math.max(1, Math.round(max * lerp(0.3, 0.09, t)));
    const counts = new Set<number>([max, max - gap]);
    // Distractors sit below the runner-up; the range always fits the remaining panels.
    const hi = max - gap - 1;
    const lo = Math.max(2, Math.min(Math.round(max * 0.55), hi - (PANELS - 2) + 1));
    while (counts.size < PANELS) counts.add(rng.int(lo, hi));
    const order = rng.shuffle([...counts]);
    const answer = order.indexOf(max);

    // From round 4 the winning panel uses smaller dots, so it *looks* emptier.
    const deceptive = i >= 3;
    const jitter = i >= 2 ? 0.35 : 0.08;
    const panels: Panel[] = order.map((count) => {
      const base = lerp(5.2, 3.6, t);
      const r = deceptive ? (count === max ? base * 0.78 : base * rng.range(1.0, 1.18)) : base;
      return { count, dots: scatter(rng, count, r, jitter) };
    });

    rounds.push({ index: i, showMs: Math.round(lerp(2600, 1300, t)), panels, answer });
  }
  return rounds;
}

/*
 * Scoring: open-ended, so mastery shows.
 *   base      100 for every correct answer (even a last-second guess after the panels go dark)
 *   bonus     up to ~730, growing steeply the faster you answer: 1000 x (1 - t/4s)^4
 *   combo     x1.0, x1.1, x1.2 ... up to x1.5 for consecutive correct answers
 * Answers faster than 300 ms are scored as 300 ms: no human reliably beats that,
 * so the cap is what a very fast person can reach, not what a script can.
 */
export const BASE_POINTS = 100;
export const BONUS_MAX = 1000;
export const BONUS_WINDOW_MS = 4000;
export const FASTEST_MS = 300;
export const COMBO_STEP = 0.1;
export const COMBO_MAX = 1.5;

export interface Answer extends RoundOutcome {
  correct: boolean;
  base: number;
  bonus: number;
  multiplier: number;
}

export function speedBonus(elapsedMs: number): number {
  const t = Math.min(BONUS_WINDOW_MS, Math.max(FASTEST_MS, elapsedMs));
  return Math.round(BONUS_MAX * (1 - t / BONUS_WINDOW_MS) ** 4);
}

/** Highest possible points for one answer: fastest time at full combo. */
export const MAX_ANSWER_POINTS = Math.round((BASE_POINTS + speedBonus(0)) * COMBO_MAX);

/**
 * Points for one answer. `pick` null means time ran out.
 * `streak` is the number of consecutive correct answers before this one.
 */
export function scoreAnswer(round: Round, pick: number | null, elapsedMs: number, streak = 0): Answer {
  if (pick === null || pick !== round.answer) {
    return { correct: false, quality: 0, points: 0, base: 0, bonus: 0, multiplier: 1 };
  }
  const bonus = speedBonus(elapsedMs);
  const multiplier = Math.min(COMBO_MAX, 1 + streak * COMBO_STEP);
  const points = Math.round((BASE_POINTS + bonus) * multiplier);
  // Share-pattern quality: how much of the possible speed bonus you earned.
  const quality = 0.25 + 0.75 * (bonus / speedBonus(0));
  return { correct: true, quality, points, base: BASE_POINTS, bonus, multiplier };
}

/** Consecutive correct answers at the end of a list of outcomes. */
export function currentStreak(outcomes: readonly RoundOutcome[]): number {
  let n = 0;
  for (let i = outcomes.length - 1; i >= 0 && outcomes[i]!.points > 0; i--) n++;
  return n;
}

export function totalScore(outcomes: readonly RoundOutcome[]): number {
  return outcomes.reduce((s, o) => s + o.points, 0);
}
