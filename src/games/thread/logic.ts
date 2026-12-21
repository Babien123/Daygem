import { createRng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Thread: draw one path that passes through the numbers in order and fills every cell.
 * Puzzles are built from a random Hamiltonian path (backbite moves on a serpentine),
 * so every puzzle has at least one solution. Any path that obeys the rules counts.
 */

export interface Puzzle {
  size: number;
  /** cell index -> checkpoint number (1-based) */
  numbers: Map<number, number>;
  /** highest number; the path must end on it */
  last: number;
  /** one known solution, for tests */
  solution: number[];
}

export const SIZES = [5, 6, 7];
/**
 * Boards and numbers per difficulty. Normal is the daily set and must not change.
 * Easy: smaller boards with more numbers to guide you. Hard: one size up on every board.
 */
const PLAN: Record<DifficultyId, readonly { size: number; checkpoints: number }[]> = {
  easy: [{ size: 4, checkpoints: 6 }, { size: 5, checkpoints: 8 }, { size: 6, checkpoints: 10 }],
  normal: [{ size: 5, checkpoints: 6 }, { size: 6, checkpoints: 8 }, { size: 7, checkpoints: 10 }],
  hard: [{ size: 6, checkpoints: 8 }, { size: 7, checkpoints: 10 }, { size: 8, checkpoints: 12 }],
};

export const cellOf = (r: number, c: number, size: number) => r * size + c;
export const rc = (cell: number, size: number) => [Math.floor(cell / size), cell % size] as const;

export function neighbours(cell: number, size: number): number[] {
  const [r, c] = rc(cell, size);
  const out: number[] = [];
  if (r > 0) out.push(cell - size);
  if (r < size - 1) out.push(cell + size);
  if (c > 0) out.push(cell - 1);
  if (c < size - 1) out.push(cell + 1);
  return out;
}

export function adjacent(a: number, b: number, size: number): boolean {
  const [ra, ca] = rc(a, size);
  const [rb, cb] = rc(b, size);
  return Math.abs(ra - rb) + Math.abs(ca - cb) === 1;
}

function randomHamiltonian(size: number, rng: ReturnType<typeof createRng>): number[] {
  const path: number[] = [];
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) path.push(cellOf(r, r % 2 ? size - 1 - c : c, size));
  const moves = size * size * 60;
  for (let m = 0; m < moves; m++) {
    if (rng.next() < 0.5) path.reverse();
    const end = path[path.length - 1]!;
    const opts = neighbours(end, size).filter((n) => n !== path[path.length - 2]);
    const n = rng.pick(opts);
    const i = path.indexOf(n);
    // Backbite: link end to n, then reverse the tail after n.
    const tail = path.splice(i + 1).reverse();
    path.push(...tail);
  }
  return path;
}

export function createPuzzles(seed: string, difficulty: DifficultyId = "normal"): Puzzle[] {
  const rng = createRng(difficulty === "normal" ? `thread:${seed}` : `thread:${difficulty}:${seed}`);
  return PLAN[difficulty].map(({ size, checkpoints: k }) => {
    const solution = randomHamiltonian(size, rng);
    const n = solution.length;
    const idx = new Set<number>([0, n - 1]);
    for (let j = 1; j < k - 1; j++) {
      const base = (j * (n - 1)) / (k - 1);
      const jitter = Math.round(rng.range(-0.3, 0.3) * ((n - 1) / (k - 1)));
      idx.add(Math.max(1, Math.min(n - 2, Math.round(base) + jitter)));
    }
    const sorted = [...idx].sort((a, b) => a - b);
    const numbers = new Map<number, number>();
    sorted.forEach((pi, j) => numbers.set(solution[pi]!, j + 1));
    return { size, numbers, last: sorted.length, solution };
  });
}

/** Can the path step onto `cell` next? */
export function canExtend(p: Puzzle, path: readonly number[], cell: number): boolean {
  const end = path[path.length - 1];
  if (end === undefined) return p.numbers.get(cell) === 1;
  if (!adjacent(end, cell, p.size) || path.includes(cell)) return false;
  const reached = path.reduce((m, c) => Math.max(m, p.numbers.get(c) ?? 0), 0);
  const num = p.numbers.get(cell);
  if (num !== undefined && num !== reached + 1) return false;
  // The last number must be the very last cell.
  if (num === p.last && path.length + 1 !== p.size * p.size) return false;
  return true;
}

export function solved(p: Puzzle, path: readonly number[]): boolean {
  if (path.length !== p.size * p.size) return false;
  if (p.numbers.get(path[0]!) !== 1 || p.numbers.get(path[path.length - 1]!) !== p.last) return false;
  let expect = 1;
  for (let i = 0; i < path.length; i++) {
    if (i > 0 && !adjacent(path[i - 1]!, path[i]!, p.size)) return false;
    const n = p.numbers.get(path[i]!);
    if (n !== undefined) {
      if (n !== expect) return false;
      expect++;
    }
  }
  return new Set(path).size === path.length;
}

/** Par time grows with the board: 25 cells ≈ 40 s, 49 cells ≈ 78 s. */
export const parMs = (size: number) => size * size * 1600;

export interface Solve extends RoundOutcome {
  ms: number | null;
}

/** 200 for solving, plus up to 800 for speed against par. Skipped = 0. */
export function scoreSolve(size: number, ms: number | null): Solve {
  if (ms === null) return { ms, points: 0, quality: 0 };
  const left = Math.max(0, 1 - ms / parMs(size));
  const bonus = Math.round(800 * left ** 1.2);
  return { ms, points: 200 + bonus, quality: 0.4 + 0.6 * left };
}
