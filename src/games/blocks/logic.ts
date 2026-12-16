import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Blocks: count the cubes in a stack drawn in isometric view. Every column stands on the floor
 * with no gaps, so cubes hidden underneath still count. Boards are rejected unless every
 * column's top is clearly visible from the default view.
 */

export const ROUNDS = 8;
/** Seconds per stack by difficulty. Normal is the daily. */
export const ROUND_MS_BY: Record<DifficultyId, number> = { easy: 20_000, normal: 15_000, hard: 20_000 };
export const ROUND_MS = ROUND_MS_BY.normal;
const speedCurve = (windowMs: number): SpeedCurve => ({ max: 100, windowMs, fastestMs: 1500, power: 1.4 });
/** Board size and tallest column per round, by difficulty. */
export const PLANS: Record<DifficultyId, { n: number; maxH: number }[]> = {
  easy: [
    { n: 3, maxH: 2 }, { n: 3, maxH: 2 }, { n: 3, maxH: 2 }, { n: 3, maxH: 2 },
    { n: 3, maxH: 3 }, { n: 3, maxH: 3 }, { n: 3, maxH: 3 }, { n: 3, maxH: 3 },
  ],
  normal: [
    { n: 3, maxH: 2 }, { n: 3, maxH: 2 }, { n: 3, maxH: 3 }, { n: 3, maxH: 3 },
    { n: 4, maxH: 3 }, { n: 4, maxH: 3 }, { n: 4, maxH: 3 }, { n: 4, maxH: 3 },
  ],
  hard: [
    { n: 4, maxH: 3 }, { n: 4, maxH: 4 }, { n: 4, maxH: 4 }, { n: 4, maxH: 4 },
    { n: 5, maxH: 3 }, { n: 5, maxH: 4 }, { n: 5, maxH: 4 }, { n: 5, maxH: 4 },
  ],
};
export const PLAN = PLANS.normal;
/** Share of a column's top that must be visible. */
export const MIN_VISIBLE = 0.3;

/** heights[y][x]. +x and +y point toward the viewer. */
export type Heights = number[][];

export interface Round {
  index: number;
  heights: Heights;
  total: number;
}

export const totalOf = (h: Heights) => h.flat().reduce((a, b) => a + b, 0);

/** Fraction of the top face of column (x, y) that the viewer can see (sampled by ray marching). */
export function topVisibility(h: Heights, x: number, y: number): number {
  const n = h.length;
  const z = h[y]![x]!;
  const S = 5;
  let seen = 0;
  for (let i = 0; i < S; i++)
    for (let j = 0; j < S; j++) {
      const px = x + (i + 0.5) / S;
      const py = y + (j + 0.5) / S;
      let hidden = false;
      for (let t = 0.01; t < 2 * n + 4 && !hidden; t += 0.02) {
        const cx = Math.floor(px + t);
        const cy = Math.floor(py + t);
        if (cx >= n || cy >= n) break;
        if (h[cy]![cx]! > z + t) hidden = true;
      }
      if (!hidden) seen++;
    }
  return seen / (S * S);
}

export function allTopsVisible(h: Heights): boolean {
  for (let y = 0; y < h.length; y++) for (let x = 0; x < h.length; x++) if (h[y]![x]! > 0 && topVisibility(h, x, y) < MIN_VISIBLE) return false;
  return true;
}

/** A quarter turn, so the stack is seen from another side. */
export function rotate(h: Heights): Heights {
  const n = h.length;
  return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => h[n - 1 - x]![y]!));
}

export function createRounds(seed: string, difficulty: DifficultyId = "normal"): Round[] {
  // Normal keeps its original seed text so daily stacks never change.
  const rng = createRng(difficulty === "normal" ? `blocks:${seed}` : `blocks:${difficulty}:${seed}`);
  return PLANS[difficulty].map(({ n, maxH }, index) => {
    for (;;) {
      const heights = Array.from({ length: n }, () => Array.from({ length: n }, () => (rng.next() < 0.18 ? 0 : rng.int(1, maxH))));
      const total = totalOf(heights);
      const hidden = heights.flat().some((v) => v >= 2);
      const lo = n === 3 ? 8 : n === 4 ? 16 : 28;
      if (total >= lo && hidden && allTopsVisible(heights)) return { index, heights, total };
    }
  });
}

export interface Answer extends RoundOutcome {
  given: number | null;
  right: boolean;
  off: number;
  speed: number;
  multiplier: number;
}

export function scoreAnswer(r: Round, given: number | null, ms: number, streak: number, roundMs: number = ROUND_MS): Answer {
  const SPEED = speedCurve(roundMs);
  if (given === null) return { given, right: false, off: Infinity, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const off = Math.abs(given - r.total);
  if (off === 1) return { given, right: false, off, speed: 0, multiplier: 1, points: 50, quality: 0.3 };
  if (off > 1) return { given, right: false, off, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { given, right: true, off, speed, multiplier, points: Math.round((150 + speed) * multiplier), quality: 0.6 + speed / SPEED.max / 2.5 };
}
