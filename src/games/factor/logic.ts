import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Factor: crack numbers into primes against the clock. 84 → tap 2, 2, 3, 7.
 * Each tap of a prime that divides what's left splits it off; a prime that doesn't divide costs time.
 * Numbers grow from two small factors to five, with bigger primes, as the run goes on.
 */

export const TIME_BY: Record<DifficultyId, number> = { easy: 75_000, normal: 60_000, hard: 60_000 };
export const PRIMES_BY: Record<DifficultyId, number[]> = {
  easy: [2, 3, 5, 7],
  normal: [2, 3, 5, 7, 11, 13],
  hard: [2, 3, 5, 7, 11, 13, 17, 19],
};
/** Seconds lost for tapping a prime that doesn't divide. */
export const PENALTY_MS = 2000;
const SPEED: SpeedCurve = { max: 60, windowMs: 9000, fastestMs: 900, power: 1.5 };
const MAX_BY: Record<DifficultyId, number> = { easy: 400, normal: 1200, hard: 4000 };

export interface Target {
  n: number;
  /** Prime factors, smallest first, with repeats. */
  factors: number[];
}

/** How many factors, and how big the primes may get, at step i of the run. */
function shape(i: number, d: DifficultyId): { count: [number, number]; top: number } {
  const primes = PRIMES_BY[d];
  const tier = Math.min(4, Math.floor(i / (d === "easy" ? 5 : 4)));
  const table: Record<DifficultyId, [number, number][]> = {
    easy: [[2, 2], [2, 3], [3, 3], [3, 4], [4, 4]],
    normal: [[2, 3], [3, 3], [3, 4], [4, 4], [4, 5]],
    hard: [[3, 3], [3, 4], [4, 4], [4, 5], [5, 6]],
  };
  const count = table[d][tier]!;
  const top = Math.min(primes.length, 3 + tier + (d === "hard" ? 2 : 0));
  return { count, top };
}

export function createTargets(seed: string, difficulty: DifficultyId = "normal", count = 60): Target[] {
  const rng = createRng(`factor:${seed}:${difficulty}`);
  const primes = PRIMES_BY[difficulty];
  const out: Target[] = [];
  for (let i = 0; out.length < count; i++) {
    const { count: c, top } = shape(out.length, difficulty);
    const k = rng.int(c[0], c[1]);
    const pool = primes.slice(0, top);
    const fs: number[] = [];
    // Bias toward small primes so numbers stay friendly, but always include one from the top of the pool late on.
    for (let j = 0; j < k; j++) fs.push(pool[Math.floor(rng.next() ** 1.6 * pool.length)]!);
    if (out.length >= 8 && top > 4 && rng.next() < 0.6) fs[0] = pool[rng.int(3, top - 1)]!;
    fs.sort((a, b) => a - b);
    const n = fs.reduce((a, b) => a * b, 1);
    // No repeats close together, nothing silly big, no 2 × 2 × 2 style runs early on.
    const recent = out.slice(-12).some((t) => t.n === n);
    const boring = fs.every((f) => f === fs[0]) && k > 2;
    if (i < 5000 && (n > MAX_BY[difficulty] || recent || boring)) continue;
    out.push({ n, factors: fs });
  }
  return out;
}

export interface Crack extends RoundOutcome {
  n: number;
  factors: number;
  misses: number;
  speed: number;
  multiplier: number;
  clean: boolean;
}

/** A number fully cracked. 30 per factor, speed bonus and combo only when there were no wrong taps. */
export function scoreCrack(t: Target, ms: number, misses: number, streak: number): Crack {
  const clean = misses === 0;
  const base = 30 * t.factors.length + 10;
  const speed = clean ? speedBonus(ms, { ...SPEED, windowMs: SPEED.windowMs + 1500 * t.factors.length }) : 0;
  const multiplier = clean ? comboMultiplier(streak) : 1;
  return { n: t.n, factors: t.factors.length, misses, speed, multiplier, clean, points: Math.round((base + speed) * multiplier), quality: clean ? 1 : Math.max(0.3, 0.7 - misses * 0.2) };
}
