import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId } from "@/platform/types";
import { type PuzzleScore, scorePuzzle } from "@/games/kit/logic-score";

/**
 * Sixes: a 6×6 sudoku. Every row, column and 2×3 box holds 1 to 6 once.
 * Every puzzle has exactly one solution (checked by countSolutions) and can be finished
 * with plain singles (checked by solveWithSingles), so it never needs a guess.
 */

export const N = 6;
export const CELLS = 36;
export const boxOf = (i: number) => Math.floor(Math.floor(i / N) / 2) * 2 + Math.floor((i % N) / 3);
export const rowOf = (i: number) => Math.floor(i / N);
export const colOf = (i: number) => i % N;

/** For each cell, the 12 other cells it shares a row, column or box with. */
export const PEERS: number[][] = Array.from({ length: CELLS }, (_, i) =>
  Array.from({ length: CELLS }, (_, j) => j).filter((j) => j !== i && (rowOf(j) === rowOf(i) || colOf(j) === colOf(i) || boxOf(j) === boxOf(i))),
);
/** The 18 units: 6 rows, 6 columns, 6 boxes. */
export const UNITS: number[][] = [
  ...Array.from({ length: N }, (_, r) => Array.from({ length: N }, (_, c) => r * N + c)),
  ...Array.from({ length: N }, (_, c) => Array.from({ length: N }, (_, r) => r * N + c)),
  ...Array.from({ length: N }, (_, b) => Array.from({ length: CELLS }, (_, i) => i).filter((i) => boxOf(i) === b)),
];

/** Givens per puzzle, by difficulty. Fewer givens, harder puzzle. Normal is the daily. */
export const GIVENS_BY: Record<DifficultyId, number[]> = { easy: [20, 18, 16], normal: [16, 14, 12], hard: [14, 12, 10] };

export interface Puzzle {
  /** 0 for an empty cell, else the given digit. */
  givens: number[];
  solution: number[];
  empties: number;
}

function fullGrid(rng: Rng): number[] {
  const g = Array<number>(CELLS).fill(0);
  const go = (i: number): boolean => {
    if (i === CELLS) return true;
    for (const d of rng.shuffle([1, 2, 3, 4, 5, 6])) {
      if (PEERS[i]!.some((j) => g[j] === d)) continue;
      g[i] = d;
      if (go(i + 1)) return true;
    }
    g[i] = 0;
    return false;
  };
  go(0);
  return g;
}

const ALL = 0b1111110;
function candMask(g: readonly number[], i: number): number {
  let m = ALL;
  for (const j of PEERS[i]!) if (g[j]) m &= ~(1 << g[j]!);
  return m;
}
const bits = (m: number) => {
  let n = 0;
  for (let x = m; x; x &= x - 1) n++;
  return n;
};

/** Number of solutions, stopping at `limit`. */
export function countSolutions(givens: readonly number[], limit = 2): number {
  const g = [...givens];
  let count = 0;
  const go = () => {
    if (count >= limit) return;
    let best = -1;
    let bestMask = 0;
    let bestN = 9;
    for (let i = 0; i < CELLS; i++) {
      if (g[i]) continue;
      const m = candMask(g, i);
      const n = bits(m);
      if (n === 0) return;
      if (n < bestN) {
        best = i;
        bestMask = m;
        bestN = n;
        if (n === 1) break;
      }
    }
    if (best < 0) {
      count++;
      return;
    }
    for (let d = 1; d <= N; d++) {
      if (!(bestMask & (1 << d))) continue;
      g[best] = d;
      go();
      g[best] = 0;
      if (count >= limit) return;
    }
  };
  go();
  return count;
}

/** Fills the grid using only naked and hidden singles. Returns the grid (zeros where it got stuck). */
export function solveWithSingles(givens: readonly number[]): number[] {
  const g = [...givens];
  for (let changed = true; changed; ) {
    changed = false;
    for (let i = 0; i < CELLS; i++) {
      if (g[i]) continue;
      const m = candMask(g, i);
      if (bits(m) === 1) {
        g[i] = Math.log2(m);
        changed = true;
      }
    }
    for (const unit of UNITS) {
      for (let d = 1; d <= N; d++) {
        if (unit.some((i) => g[i] === d)) continue;
        const spots = unit.filter((i) => !g[i] && candMask(g, i) & (1 << d));
        if (spots.length === 1) {
          g[spots[0]!] = d;
          changed = true;
        }
      }
    }
  }
  return g;
}

function makePuzzle(target: number, rng: Rng): Puzzle {
  const solution = fullGrid(rng);
  const givens = [...solution];
  let left = CELLS;
  // Remove cells in rotationally symmetric pairs (prettier), keeping one solution and no guessing.
  const order = rng.shuffle(Array.from({ length: CELLS / 2 }, (_, i) => i));
  for (const i of order) {
    if (left <= target) break;
    const j = CELLS - 1 - i;
    const keep = [givens[i]!, givens[j]!];
    givens[i] = 0;
    givens[j] = 0;
    if (countSolutions(givens) === 1 && !solveWithSingles(givens).includes(0)) left -= 2;
    else {
      givens[i] = keep[0]!;
      givens[j] = keep[1]!;
    }
  }
  // Odd targets: take away one more single cell if it still works.
  if (left > target)
    for (const i of rng.shuffle(Array.from({ length: CELLS }, (_, k) => k))) {
      if (!givens[i] || left <= target) continue;
      const keep = givens[i]!;
      givens[i] = 0;
      if (countSolutions(givens) === 1 && !solveWithSingles(givens).includes(0)) left--;
      else givens[i] = keep;
    }
  return { givens, solution, empties: CELLS - left };
}

export function createPuzzles(seed: string, difficulty: DifficultyId = "normal"): Puzzle[] {
  const rng = createRng(`sixes:${difficulty}:${seed}`);
  return GIVENS_BY[difficulty].map((t) => makePuzzle(t, rng));
}

/** Par time: about six seconds per empty cell. */
export const parMs = (p: Puzzle) => p.empties * 6000;
export const MISTAKE_COST = 40;

export function scoreSixes(p: Puzzle, solved: boolean, ms: number, mistakes: number): PuzzleScore {
  return scorePuzzle({ solved, ms, parMs: parMs(p), mistakes, mistakeCost: MISTAKE_COST });
}

/** Units (row / column / box) that `cell` belongs to which are now complete. */
export function completedUnits(grid: readonly number[], cell: number): number[][] {
  return UNITS.filter((u) => u.includes(cell) && u.every((i) => grid[i]));
}
