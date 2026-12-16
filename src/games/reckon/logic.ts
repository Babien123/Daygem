import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Reckon: four numbers and a target. Combine two numbers at a time with + − × ÷
 * until one of them is the target. Results must stay whole and positive.
 */

export const PUZZLES = 5;
export const PUZZLE_MS = 45_000;
export type Op = "+" | "-" | "×" | "÷";
export const OPS: Op[] = ["+", "-", "×", "÷"];

export function apply(a: number, op: Op, b: number): number | null {
  switch (op) {
    case "+":
      return a + b;
    case "-":
      return a - b > 0 ? a - b : null;
    case "×":
      return a * b;
    case "÷":
      return b !== 0 && a % b === 0 ? a / b : null;
  }
}

export interface Puzzle {
  index: number;
  numbers: number[];
  target: number;
  /** one way to get there, for the reveal */
  solution: string[];
}

/** Can `target` be reached from `nums`? Returns the steps of one way, or null. */
export function solve(nums: readonly number[], target: number, maxSteps = 3): string[] | null {
  if (nums.includes(target)) return [];
  if (nums.length < 2 || maxSteps === 0) return null;
  for (let i = 0; i < nums.length; i++)
    for (let j = 0; j < nums.length; j++) {
      if (i === j) continue;
      for (const op of OPS) {
        const r = apply(nums[i]!, op, nums[j]!);
        if (r === null) continue;
        const rest = nums.filter((_, k) => k !== i && k !== j);
        const sub = solve([...rest, r], target, maxSteps - 1);
        if (sub) return [`${nums[i]} ${op} ${nums[j]} = ${r}`, ...sub];
      }
    }
  return null;
}

export function createPuzzles(seed: string): Puzzle[] {
  const rng = createRng(`reckon:${seed}`);
  const puzzles: Puzzle[] = [];
  while (puzzles.length < PUZZLES) {
    const index = puzzles.length;
    const big = index >= 2 ? [rng.pick([10, 12, 15, 20, 25])] : [];
    const numbers = [...Array.from({ length: 4 - big.length }, () => rng.int(1, 9)), ...big];
    // Walk a random path through the numbers to make a target.
    let pool = rng.shuffle(numbers);
    const steps = index < 2 ? 2 : 3;
    let ok = true;
    for (let k = 0; k < steps; k++) {
      const [a, b, ...rest] = pool;
      const choices = OPS.map((op) => apply(a!, op, b!)).filter((x): x is number => x !== null && x > 1);
      if (!choices.length) {
        ok = false;
        break;
      }
      pool = rng.shuffle([rng.pick(choices), ...rest]);
    }
    const target = pool.find((x) => x >= 12 && x <= 150);
    if (!ok || target === undefined || numbers.includes(target)) continue;
    // Not solvable in a single step: there should be some thinking.
    if (solve(numbers, target, 1)) continue;
    const solution = solve(numbers, target);
    if (!solution) continue;
    puzzles.push({ index, numbers, target, solution });
  }
  return puzzles;
}

export interface Result extends RoundOutcome {
  solved: boolean;
  ms: number;
}

/** 200 for solving plus up to 300 for speed (nothing extra after 40 s). */
export function scoreSolve(ms: number | null): Result {
  if (ms === null) return { solved: false, ms: PUZZLE_MS, points: 0, quality: 0 };
  const speed = Math.round(300 * Math.max(0, 1 - Math.max(0, ms - 4000) / 36_000) ** 1.5);
  return { solved: true, ms, points: 200 + speed, quality: 0.4 + (0.6 * speed) / 300 };
}
