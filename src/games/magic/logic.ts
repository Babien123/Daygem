import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Magic: a 3 × 3 grid with some numbers missing. Every row and column has a target sum (and on the
 * last puzzles, the diagonals too). Place the loose tiles so every sum is right. Each puzzle is
 * generated with exactly one way to place the tiles, checked by trying every arrangement.
 */

export const PUZZLES = 5;
export const PUZZLE_MS = 90_000;
const SPEED: SpeedCurve = { max: 250, windowMs: PUZZLE_MS, fastestMs: 6000, power: 1.4 };

export interface Puzzle {
  /** The full grid, row by row. */
  grid: number[];
  /** Positions (0..8) that start empty. */
  empty: number[];
  rows: number[];
  cols: number[];
  /** Diagonal targets [top-left to bottom-right, top-right to bottom-left], when they count. */
  diags: [number, number] | null;
  /** The loose tiles, smallest first. */
  tiles: number[];
}

export const LINES_ROW = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
];
export const LINES_COL = [
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
];
export const LINES_DIAG = [
  [0, 4, 8],
  [2, 4, 6],
];

const sum = (g: readonly (number | null)[], line: readonly number[]) => line.reduce((t, i) => t + (g[i] ?? 0), 0);

function permutations<T>(xs: readonly T[]): T[][] {
  if (xs.length <= 1) return [xs.slice()];
  const out: T[][] = [];
  xs.forEach((x, i) => {
    for (const p of permutations([...xs.slice(0, i), ...xs.slice(i + 1)])) out.push([x, ...p]);
  });
  return out;
}

/** Number of ways to place the tiles so every target holds (stops counting at 2). */
export function countSolutions(p: Pick<Puzzle, "grid" | "empty" | "rows" | "cols" | "diags" | "tiles">): number {
  const g: (number | null)[] = p.grid.map((v, i) => (p.empty.includes(i) ? null : v));
  const lines = [...LINES_ROW.map((l, k) => [l, p.rows[k]!] as const), ...LINES_COL.map((l, k) => [l, p.cols[k]!] as const), ...(p.diags ? LINES_DIAG.map((l, k) => [l, p.diags![k]!] as const) : [])];
  let n = 0;
  for (const perm of permutations(p.tiles)) {
    p.empty.forEach((pos, k) => (g[pos] = perm[k]!));
    if (lines.every(([l, t]) => sum(g, l) === t)) if (++n > 1) return n;
  }
  return n;
}

const PLAN: Record<DifficultyId, { empty: number[]; top: number[]; diag: boolean[] }> = {
  easy: { empty: [2, 3, 4, 4, 5], top: [9, 9, 9, 12, 12], diag: [false, false, false, false, false] },
  normal: { empty: [3, 4, 5, 6, 6], top: [9, 9, 12, 15, 15], diag: [false, false, false, false, true] },
  hard: { empty: [5, 6, 6, 7, 7], top: [12, 15, 15, 20, 20], diag: [false, true, false, true, true] },
};

function makePuzzle(rng: Rng, empties: number, top: number, diag: boolean): Puzzle {
  for (let attempt = 0; ; attempt++) {
    const grid = rng.shuffle(Array.from({ length: top }, (_, i) => i + 1)).slice(0, 9);
    const rows = LINES_ROW.map((l) => sum(grid, l));
    const cols = LINES_COL.map((l) => sum(grid, l));
    const diags: [number, number] | null = diag ? [sum(grid, LINES_DIAG[0]!), sum(grid, LINES_DIAG[1]!)] : null;
    // A couple of different sets of empty cells per grid before trying a new grid.
    for (let t = 0; t < 4; t++) {
      // Keep at least one given number in every row or the puzzle feels like guessing.
      const empty = rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, empties).sort((a, b) => a - b);
      if (empties <= 6 && LINES_ROW.some((l) => l.every((i) => empty.includes(i)))) continue;
      const tiles = empty.map((i) => grid[i]!).sort((a, b) => a - b);
      const p = { grid, empty, rows, cols, diags, tiles };
      if (countSolutions(p) === 1) return p;
    }
    if (attempt > 400) {
      // Practically never reached; fall back to one fewer empty cell, which is always easier to make unique.
      return makePuzzle(rng, Math.max(1, empties - 1), top, diag);
    }
  }
}

export function createPuzzles(seed: string, difficulty: DifficultyId = "normal"): Puzzle[] {
  const rng = createRng(`magic:${seed}:${difficulty}`);
  const plan = PLAN[difficulty];
  return plan.empty.map((e, i) => makePuzzle(rng, e, plan.top[i]!, plan.diag[i]!));
}

export interface Result extends RoundOutcome {
  solved: boolean;
  moves: number;
  extra: number;
  speed: number;
  multiplier: number;
  base: number;
  /** Tiles in the right place when time ran out. */
  correct: number;
}

/** Solved: 200 + 25 per empty cell + time bonus, less 10 per extra move, × combo. Timed out: 15 per tile placed right. */
export function scorePuzzle(p: Puzzle, solved: boolean, ms: number, moves: number, correct: number, streak: number): Result {
  const base = 200 + 25 * p.empty.length;
  if (!solved) return { solved, moves, extra: 0, speed: 0, multiplier: 1, base, correct, points: 15 * correct, quality: Math.min(0.5, (correct / p.empty.length) * 0.5) };
  const extra = Math.max(0, moves - p.empty.length);
  const penalty = Math.min(Math.round(base / 2), extra * 10);
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { solved, moves, extra, speed, multiplier, base, correct, points: Math.round((base - penalty + speed) * multiplier), quality: extra === 0 ? 1 : Math.max(0.6, 1 - extra * 0.05) };
}

/** Line state for the board edges: "ok" when full and right, "over" when it can't be right any more. */
export function lineState(g: readonly (number | null)[], line: readonly number[], target: number): "ok" | "over" | "open" {
  const s = sum(g, line);
  const full = line.every((i) => g[i] !== null);
  if (full) return s === target ? "ok" : "over";
  return s >= target ? "over" : "open";
}

export function lineSum(g: readonly (number | null)[], line: readonly number[]): number {
  return sum(g, line);
}
