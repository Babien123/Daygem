import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Quickfire: a sum flashes up with an answer. Right or wrong? 45 seconds, as many as you can.
 * Wrong answers are near misses (off by a little, or a classic slip), never wild.
 */

export const TIME_MS = 45_000;

export interface Sum {
  index: number;
  text: string;
  shown: number;
  correct: boolean;
}

type Op = (rng: Rng, tier: number) => { text: string; value: number };

const add: Op = (rng, t) => {
  const a = rng.int(t ? 12 : 2, t > 1 ? 99 : t ? 60 : 20);
  const b = rng.int(t ? 12 : 2, t > 1 ? 99 : t ? 60 : 20);
  return { text: `${a} + ${b}`, value: a + b };
};
const sub: Op = (rng, t) => {
  const a = rng.int(t ? 30 : 10, t > 1 ? 150 : t ? 90 : 30);
  const b = rng.int(2, a - 1);
  return { text: `${a} − ${b}`, value: a - b };
};
const mul: Op = (rng, t) => {
  const a = rng.int(2, t > 1 ? 15 : 9);
  const b = rng.int(2, t ? 12 : 9);
  return { text: `${a} × ${b}`, value: a * b };
};
const div: Op = (rng, t) => {
  const b = rng.int(2, t > 1 ? 12 : 9);
  const q = rng.int(2, t ? 12 : 9);
  return { text: `${b * q} ÷ ${b}`, value: q };
};
const mixed: Op = (rng) => {
  const a = rng.int(2, 9);
  const b = rng.int(2, 9);
  const c = rng.int(2, 20);
  return { text: `${a} × ${b} + ${c}`, value: a * b + c };
};

/** Free play: Easy keeps to simple sums for longer; Hard starts mid-way and only uses subtle slips. */
export const TIME_BY: Record<DifficultyId, number> = { easy: 60_000, normal: TIME_MS, hard: 40_000 };
const tierOf = (index: number, d: DifficultyId) =>
  d === "easy" ? (index < 20 ? 0 : 1) : d === "hard" ? (index < 4 ? 1 : 2) : index < 8 ? 0 : index < 20 ? 1 : 2;

export function createSums(seed: string, count = 120, difficulty: DifficultyId = "normal"): Sum[] {
  const rng = createRng(difficulty === "normal" ? `quickfire:${seed}` : `quickfire:${difficulty}:${seed}`);
  return Array.from({ length: count }, (_, index) => {
    const tier = tierOf(index, difficulty);
    const ops = tier === 0 ? [add, sub, mul] : tier === 1 ? [add, sub, mul, div] : [add, sub, mul, div, mixed];
    const { text, value } = rng.pick(ops)(rng, tier);
    const correct = rng.next() < 0.5;
    let shown = value;
    if (!correct) {
      const slips = difficulty === "hard" ? [value + 1, value - 1, value + 2, value - 2, value + 10, value - 10] : [value + 1, value - 1, value + 2, value - 2, value + 10, value - 10, value + rng.int(3, 6)];
      shown = rng.pick(slips.filter((x) => x >= 0 && x !== value));
    }
    return { index, text, shown, correct };
  });
}

export const SPEED: SpeedCurve = { max: 40, windowMs: 3500, fastestMs: 500, power: 1.5 };

export interface Call extends RoundOutcome {
  right: boolean;
}

export function scoreCall(sum: Sum, saidTrue: boolean, ms: number, streak: number): Call {
  const right = saidTrue === sum.correct;
  if (!right) return { right, points: 0, quality: 0 };
  return { right, points: Math.round((20 + speedBonus(ms, SPEED)) * comboMultiplier(streak)), quality: 1 - Math.min(1, ms / 3500) };
}
