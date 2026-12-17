import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Crowns: place one crown in every row, every column and every coloured region.
 * Crowns may not touch, not even diagonally. Every puzzle has exactly one solution
 * (checked by the solver below before it's used).
 */

export const SIZES = [6, 7, 8];
/** Board sizes per free-play difficulty; Normal is the daily. */
export const SIZES_BY: Record<DifficultyId, number[]> = { easy: [5, 5, 6], normal: SIZES, hard: [8, 9, 9] };

export interface Puzzle {
  size: number;
  /** region id per cell, row-major */
  regions: number[];
  /** column of the crown in each row */
  solution: number[];
}

function randomPlacement(n: number, rng: Rng): number[] | null {
  const cols: number[] = [];
  const used = new Set<number>();
  const go = (r: number): boolean => {
    if (r === n) return true;
    for (const c of rng.shuffle(Array.from({ length: n }, (_, i) => i))) {
      if (used.has(c) || (r > 0 && Math.abs(cols[r - 1]! - c) <= 1)) continue;
      used.add(c);
      cols.push(c);
      if (go(r + 1)) return true;
      cols.pop();
      used.delete(c);
    }
    return false;
  };
  return go(0) ? cols : null;
}

function growRegions(n: number, seeds: number[], rng: Rng): number[] {
  const regions = Array<number>(n * n).fill(-1);
  seeds.forEach((cell, id) => (regions[cell] = id));
  let frontier = [...seeds];
  while (frontier.length) {
    const i = rng.int(0, frontier.length - 1);
    const cell = frontier[i]!;
    const r = Math.floor(cell / n);
    const c = cell % n;
    const free = [r > 0 ? cell - n : -1, r < n - 1 ? cell + n : -1, c > 0 ? cell - 1 : -1, c < n - 1 ? cell + 1 : -1].filter((x) => x >= 0 && regions[x] === -1);
    if (!free.length) {
      frontier.splice(i, 1);
      continue;
    }
    const nb = rng.pick(free);
    regions[nb] = regions[cell]!;
    frontier.push(nb);
  }
  return regions;
}

/** Counts solutions, stopping at `limit`. Bitmasks instead of Sets: this runs thousands of times per hard puzzle. */
export function countSolutions(n: number, regions: readonly number[], limit = 2): number {
  let count = 0;
  const regionBit = regions.map((g) => 1 << g);
  const go = (r: number, usedC: number, usedR: number, prev: number) => {
    if (r === n) {
      count++;
      return;
    }
    const row = r * n;
    for (let c = 0; c < n && count < limit; c++) {
      const cb = 1 << c;
      const rb = regionBit[row + c]!;
      if (usedC & cb || usedR & rb || (prev >= 0 && c >= prev - 1 && c <= prev + 1)) continue;
      go(r + 1, usedC | cb, usedR | rb, c);
    }
  };
  go(0, 0, 0, -1);
  return count;
}

export function createPuzzles(seed: string, difficulty: DifficultyId = "normal"): Puzzle[] {
  const rng = createRng(difficulty === "normal" ? `crowns:${seed}` : `crowns:${difficulty}:${seed}`);
  return SIZES_BY[difficulty].map((size) => {
    for (;;) {
      const solution = randomPlacement(size, rng);
      if (!solution) continue;
      const regions = growRegions(size, solution.map((c, r) => r * size + c), rng);
      if (countSolutions(size, regions) === 1) return { size, regions, solution };
    }
  });
}

export type Mark = 0 | 1 | 2; // empty, cross, crown

/** Cells whose crown breaks a rule (same row/col/region or touching). */
export function conflicts(p: Puzzle, marks: readonly Mark[]): Set<number> {
  const n = p.size;
  const crowns = marks.flatMap((m, i) => (m === 2 ? [i] : []));
  const bad = new Set<number>();
  for (let a = 0; a < crowns.length; a++)
    for (let b = a + 1; b < crowns.length; b++) {
      const i = crowns[a]!;
      const j = crowns[b]!;
      const [ri, ci, rj, cj] = [Math.floor(i / n), i % n, Math.floor(j / n), j % n];
      if (ri === rj || ci === cj || p.regions[i] === p.regions[j] || (Math.abs(ri - rj) <= 1 && Math.abs(ci - cj) <= 1)) {
        bad.add(i);
        bad.add(j);
      }
    }
  return bad;
}

export function solved(p: Puzzle, marks: readonly Mark[]): boolean {
  const crowns = marks.filter((m) => m === 2).length;
  return crowns === p.size && conflicts(p, marks).size === 0;
}

export const parMs = (size: number) => size * size * 2000;

export interface Solve extends RoundOutcome {
  ms: number | null;
}

/** 200 for a solve plus up to 800 for speed against par. */
export function scoreSolve(size: number, ms: number | null): Solve {
  if (ms === null) return { ms, points: 0, quality: 0 };
  const left = Math.max(0, 1 - ms / parMs(size));
  return { ms, points: 200 + Math.round(800 * left ** 1.2), quality: 0.4 + 0.6 * left };
}
