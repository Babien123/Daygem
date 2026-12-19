import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Signs: 6 ? 3 ? 2 = 20. Fill the gaps with + − × ÷ so the sum is true, with normal precedence
 * (× and ÷ before + and −). Every puzzle has exactly one set of signs that works, and the intended
 * answer only ever divides exactly. Two gaps at first, then three (and four on hard).
 */

export type Op = "+" | "−" | "×" | "÷";
export const OPS: readonly Op[] = ["+", "−", "×", "÷"];
export const TIME_BY: Record<DifficultyId, number> = { easy: 90_000, normal: 75_000, hard: 75_000 };
const SPEED: SpeedCurve = { max: 70, windowMs: 14_000, fastestMs: 1500, power: 1.5 };

export interface Puzzle {
  nums: number[];
  ops: Op[];
  target: number;
}

/** Value with precedence, or null when it isn't a finite number (÷ 0). Fractions are allowed here. */
export function evaluate(nums: readonly number[], ops: readonly Op[]): number | null {
  const terms: number[] = [];
  const signs: number[] = [1];
  let cur = nums[0]!;
  for (let i = 0; i < ops.length; i++) {
    const op = ops[i]!;
    const n = nums[i + 1]!;
    if (op === "×") cur *= n;
    else if (op === "÷") {
      if (n === 0) return null;
      cur /= n;
    } else {
      terms.push(cur);
      signs.push(op === "+" ? 1 : -1);
      cur = n;
    }
  }
  terms.push(cur);
  const v = terms.reduce((t, x, i) => t + signs[i]! * x, 0);
  return Number.isFinite(v) ? v : null;
}

/** True when every ÷ in the expression divides a whole number exactly. */
export function divisionsExact(nums: readonly number[], ops: readonly Op[]): boolean {
  let cur = nums[0]!;
  for (let i = 0; i < ops.length; i++) {
    const op = ops[i]!;
    const n = nums[i + 1]!;
    if (op === "×") cur *= n;
    else if (op === "÷") {
      if (n === 0 || cur % n !== 0) return false;
      cur /= n;
    } else cur = n;
  }
  return true;
}

const same = (a: number | null, b: number) => a !== null && Math.abs(a - b) < 1e-9;

export function allOps(k: number): Op[][] {
  let out: Op[][] = [[]];
  for (let i = 0; i < k; i++) out = out.flatMap((o) => OPS.map((x) => [...o, x]));
  return out;
}

/** Every sign combination that hits the target. */
export function solutions(nums: readonly number[], target: number): Op[][] {
  return allOps(nums.length - 1).filter((o) => same(evaluate(nums, o), target));
}

function gapsAt(i: number, d: DifficultyId): number {
  if (d === "easy") return i < 6 ? 2 : 3;
  if (d === "hard") return i < 3 ? 3 : 4;
  return i < 3 ? 2 : 3;
}

export function createPuzzles(seed: string, difficulty: DifficultyId = "normal", count = 60): Puzzle[] {
  const rng = createRng(`signs:${seed}:${difficulty}`);
  const top = difficulty === "easy" ? 9 : difficulty === "hard" ? 15 : 12;
  const out: Puzzle[] = [];
  let guard = 0;
  while (out.length < count) {
    guard++;
    const k = gapsAt(out.length, difficulty);
    const nums = Array.from({ length: k + 1 }, () => rng.int(1, top));
    // Weighted so × and ÷ show up a lot: precedence is the fun part.
    const ops = Array.from({ length: k }, () => rng.pick<Op>(["+", "−", "×", "×", "÷", "÷", "+", "−"]));
    if (!divisionsExact(nums, ops)) continue;
    const target = evaluate(nums, ops)!;
    if (!Number.isInteger(target) || target < 0 || target > (difficulty === "hard" ? 200 : 120)) continue;
    // Skip dull ones: ones and ÷1 / ×1 make many signs look alike, and they're usually not unique anyway.
    if (guard < 20_000 && nums.some((n, i) => n === 1 && i > 0)) continue;
    if (guard < 20_000 && out.length > 1 && ops.every((o) => o === "+" || o === "−")) continue;
    if (solutions(nums, target).length !== 1) continue;
    const prev = out[out.length - 1];
    if (prev && prev.target === target) continue;
    out.push({ nums, ops, target });
  }
  return out;
}

export interface Attempt extends RoundOutcome {
  /** "first" first try, "retry" solved after a wrong try, "skip" skipped. */
  how: "first" | "retry" | "skip";
  speed: number;
  multiplier: number;
}

export function scoreSolve(how: Attempt["how"], ms: number, streak: number, gaps: number): Attempt {
  if (how === "skip") return { how, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const base = 70 + 15 * gaps;
  if (how === "retry") return { how, speed: 0, multiplier: 1, points: Math.round(base / 2), quality: 0.5 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { how, speed, multiplier, points: Math.round((base + speed) * multiplier), quality: 1 };
}
