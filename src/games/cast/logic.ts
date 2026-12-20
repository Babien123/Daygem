import { comboMultiplier } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Cast: two lamps throw a stack of cubes' shadow onto two walls. You get the two shadows and build a
 * stack that casts exactly them, on a small floor grid, with as few cubes as you can. Par is the true
 * minimum: for every height, as many towers as the busier of the two shadows needs at that height.
 */

export interface Round {
  index: number;
  n: number;
  maxH: number;
  /** Front shadow: tallest tower in each column x (seen along y). */
  front: number[];
  /** Side shadow: tallest tower in each row y (seen along x). */
  side: number[];
  /** Fewest cubes that cast both shadows. */
  par: number;
  /** Most cubes that still cast them (every tower as tall as allowed). */
  most: number;
  /** One stack at par, as heights[y][x]. */
  example: number[][];
  ms: number;
}

export const ROUNDS = 6;
export const PLANS: Record<DifficultyId, { n: number; maxH: number }[]> = {
  easy: [{ n: 3, maxH: 3 }, { n: 3, maxH: 3 }, { n: 3, maxH: 3 }, { n: 3, maxH: 3 }, { n: 4, maxH: 3 }, { n: 4, maxH: 3 }],
  normal: [{ n: 3, maxH: 3 }, { n: 3, maxH: 4 }, { n: 4, maxH: 4 }, { n: 4, maxH: 4 }, { n: 4, maxH: 4 }, { n: 4, maxH: 4 }],
  hard: [{ n: 4, maxH: 4 }, { n: 4, maxH: 4 }, { n: 4, maxH: 5 }, { n: 5, maxH: 4 }, { n: 5, maxH: 5 }, { n: 5, maxH: 5 }],
};

export const frontOf = (h: number[][]) => h[0]!.map((_, x) => Math.max(...h.map((row) => row[x]!)));
export const sideOf = (h: number[][]) => h.map((row) => Math.max(...row));
export const cubesOf = (h: number[][]) => h.flat().reduce((a, b) => a + b, 0);
export const same = (a: number[], b: number[]) => a.length === b.length && a.every((v, i) => v === b[i]);

/** Fewest cubes casting both shadows (their tallest values must agree). */
export function parOf(front: number[], side: number[]): number {
  let sum = 0;
  for (let v = 1; v <= Math.max(...front, ...side); v++) {
    sum += v * Math.max(front.filter((f) => f === v).length, side.filter((s) => s === v).length);
  }
  return sum;
}

/** A stack at par: pair up equal heights on the diagonal, the rest leaning on the tallest line. */
export function parStack(front: number[], side: number[]): number[][] {
  const n = front.length;
  const h = Array.from({ length: n }, () => Array.from({ length: n }, () => 0));
  const fx = front.map((v, i) => [v, i] as const).filter(([v]) => v > 0);
  const sy = side.map((v, i) => [v, i] as const).filter(([v]) => v > 0);
  const top = Math.max(...front);
  const tx = front.indexOf(top);
  const ty = side.indexOf(top);
  const usedX = new Set<number>();
  const usedY = new Set<number>();
  // Equal heights pair up in one tower that serves both shadows.
  for (let v = top; v >= 1; v--) {
    const xs = fx.filter(([f]) => f === v).map(([, i]) => i);
    const ys = sy.filter(([s]) => s === v).map(([, i]) => i);
    for (let k = 0; k < Math.min(xs.length, ys.length); k++) {
      h[ys[k]!]![xs[k]!] = v;
      usedX.add(xs[k]!);
      usedY.add(ys[k]!);
    }
  }
  // Leftovers stand in the tallest row / column, which their height can never spoil.
  for (const [v, x] of fx) if (!usedX.has(x)) h[ty]![x] = Math.max(h[ty]![x]!, v);
  for (const [v, y] of sy) if (!usedY.has(y)) h[y]![tx] = Math.max(h[y]![tx]!, v);
  return h;
}

export function mostOf(front: number[], side: number[]): number {
  return side.reduce((a, s) => a + front.reduce((b, f) => b + Math.min(f, s), 0), 0);
}

export function createRounds(seed: string, difficulty: DifficultyId = "normal"): Round[] {
  const rng = createRng(`cast:${seed}:${difficulty}`);
  return PLANS[difficulty].map(({ n, maxH }, index) => {
    for (let attempt = 0; ; attempt++) {
      const h = Array.from({ length: n }, () => Array.from({ length: n }, () => (rng.next() < 0.35 ? 0 : rng.int(1, maxH))));
      const front = frontOf(h);
      const side = sideOf(h);
      const zeros = front.filter((v) => !v).length + side.filter((v) => !v).length;
      if (zeros > 1) continue;
      const par = parOf(front, side);
      const most = mostOf(front, side);
      // Worth thinking about: plain filling must overshoot par by a fair bit.
      if (attempt < 400 && most - par < n + 1) continue;
      if (attempt < 400 && new Set([...front, ...side]).size < 3) continue;
      return { index, n, maxH, front, side, par, most, example: parStack(front, side), ms: Math.round(30_000 + n * n * 2_400) };
    }
  });
}

export interface Answer extends RoundOutcome {
  /** Both shadows matched. */
  matched: boolean;
  /** At par: keeps the combo. */
  correct: boolean;
  cubes: number;
  thrift: number;
  speed: number;
  multiplier: number;
}

export const MATCH = 100;
export const THRIFT_MAX = 100;
export const SPEED_MAX = 50;

/** 100 for casting both shadows, up to 100 for thrift (25 off per cube over par), up to 50 for speed. */
export function scoreRound(r: Round, heights: number[][], ms: number, streak: number): Answer {
  const cubes = cubesOf(heights);
  const matched = same(frontOf(heights), r.front) && same(sideOf(heights), r.side);
  if (!matched) return { matched, correct: false, cubes, thrift: 0, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const over = Math.max(0, cubes - r.par);
  const thrift = Math.max(0, THRIFT_MAX - 25 * over);
  const speed = Math.round(SPEED_MAX * (1 - Math.min(1, Math.max(0, ms) / r.ms)) ** 1.3);
  const correct = over === 0;
  const multiplier = correct ? comboMultiplier(streak) : 1;
  return { matched, correct, cubes, thrift, speed, multiplier, points: Math.round((MATCH + thrift + speed) * multiplier), quality: 0.35 + 0.65 * (thrift / THRIFT_MAX) };
}
