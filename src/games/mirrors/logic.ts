import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId } from "@/platform/types";
import { type PuzzleScore, scorePuzzle } from "@/games/kit/logic-score";

/**
 * Mirrors: a dark box with mirror slots. Every slot holds a diagonal mirror, either / or \.
 * Lasers shine in from the edge and each must leave the box at its own matching target.
 * Turn the mirrors until every laser lands. The lasers are picked so that exactly one way of
 * setting the mirrors works: `countSettings` checks every one of the 2^k settings.
 */

/** [size, mirror slots] per puzzle, by difficulty. Normal is the daily. */
export const BOARDS_BY: Record<DifficultyId, [number, number][]> = {
  easy: [[4, 4], [5, 5], [5, 6]],
  normal: [[5, 6], [5, 8], [6, 9]],
  hard: [[6, 9], [6, 11], [7, 12]],
};
export const MAX_LASERS = 5;

/** 0 no mirror, 1 "/", 2 "\". */
export type Mirror = 0 | 1 | 2;

export interface Laser {
  from: number;
  to: number;
}

export interface Box {
  size: number;
  /** Mirror slot cells, row-major, sorted. */
  slots: number[];
  /** The one working setting, one entry per slot (1 or 2). */
  solution: Mirror[];
  lasers: Laser[];
}

/*
 * Ports are numbered clockwise: 0..n-1 along the top (left to right), n..2n-1 down the right side,
 * 2n..3n-1 along the bottom (left to right), 3n..4n-1 down the left side.
 */
export function portEntry(n: number, p: number): { r: number; c: number; dr: number; dc: number } {
  if (p < n) return { r: 0, c: p, dr: 1, dc: 0 };
  if (p < 2 * n) return { r: p - n, c: n - 1, dr: 0, dc: -1 };
  if (p < 3 * n) return { r: n - 1, c: p - 2 * n, dr: -1, dc: 0 };
  return { r: p - 3 * n, c: 0, dr: 0, dc: 1 };
}

/** Where a beam leaving cell (r, c) in direction (dr, dc) crosses the edge. */
function exitPort(n: number, r: number, c: number): number {
  if (r < 0) return c;
  if (c >= n) return n + r;
  if (r >= n) return 2 * n + c;
  return 3 * n + r;
}

export interface Trace {
  exit: number;
  /** Cells the beam passes through, in order. */
  cells: number[];
}

/** Follows a beam in from port `p` through `grid` (a Mirror per cell). */
export function trace(n: number, grid: ArrayLike<number>, p: number): Trace {
  let { r, c, dr, dc } = portEntry(n, p);
  const cells: number[] = [];
  for (let guard = 0; guard < 4 * n * n + 4; guard++) {
    const i = r * n + c;
    cells.push(i);
    const m = grid[i];
    if (m === 1) [dr, dc] = [-dc, -dr];
    else if (m === 2) [dr, dc] = [dc, dr];
    r += dr;
    c += dc;
    if (r < 0 || c < 0 || r >= n || c >= n) return { exit: exitPort(n, r, c), cells };
  }
  return { exit: -1, cells };
}

const gridOf = (n: number, slots: readonly number[], setting: readonly number[]) => {
  const g = new Uint8Array(n * n);
  slots.forEach((s, j) => (g[s] = setting[j]!));
  return g;
};
const maskGrid = (n: number, slots: readonly number[], mask: number) => {
  const g = new Uint8Array(n * n);
  slots.forEach((s, j) => (g[s] = mask & (1 << j) ? 2 : 1));
  return g;
};

/** How many all-mirror settings send every laser to its target (stops at `limit`). */
export function countSettings(b: Box, limit = 2): number {
  let count = 0;
  for (let mask = 0; mask < 1 << b.slots.length && count < limit; mask++) {
    const g = maskGrid(b.size, b.slots, mask);
    if (b.lasers.every((l) => trace(b.size, g, l.from).exit === l.to)) count++;
  }
  return count;
}

function attempt(n: number, k: number, rng: Rng): Box | null {
  const slots = rng.shuffle(Array.from({ length: n * n }, (_, i) => i)).slice(0, k).sort((a, b) => a - b);
  const solution = slots.map(() => (rng.next() < 0.5 ? 1 : 2) as Mirror);
  const solGrid = gridOf(n, slots, solution);
  // Every beam path under the solution, once per pair of ends, that touches at least one mirror.
  const seen = new Set<number>();
  const beams: { a: number; b: number; hits: number }[] = [];
  for (const p of rng.shuffle(Array.from({ length: 4 * n }, (_, i) => i))) {
    if (seen.has(p)) continue;
    const t = trace(n, solGrid, p);
    seen.add(p);
    seen.add(t.exit);
    const hits = new Set(t.cells.filter((c) => solGrid[c])).size;
    if (hits) beams.push({ a: p, b: t.exit, hits });
  }
  let cands = Array.from({ length: 1 << k }, (_, m) => m);
  const grids = new Map<number, Uint8Array>();
  const gridFor = (m: number) => {
    let g = grids.get(m);
    if (!g) grids.set(m, (g = maskGrid(n, slots, m)));
    return g;
  };
  const chosen: typeof beams = [];
  while (cands.length > 1) {
    let best: (typeof beams)[number] | null = null;
    let bestLeft = cands.length;
    for (const bm of beams) {
      if (chosen.includes(bm)) continue;
      let left = 0;
      for (const m of cands) if (trace(n, gridFor(m), bm.a).exit === bm.b) left++;
      if (left < bestLeft || (best && left === bestLeft && bm.hits > best.hits)) {
        best = bm;
        bestLeft = left;
      }
    }
    if (!best || bestLeft === cands.length) return null;
    chosen.push(best);
    if (chosen.length > MAX_LASERS) return null;
    const bm = best;
    cands = cands.filter((m) => trace(n, gridFor(m), bm.a).exit === bm.b);
  }
  if (chosen.length < 2) return null;
  const lasers = chosen.map((bm) => (rng.next() < 0.5 ? { from: bm.a, to: bm.b } : { from: bm.b, to: bm.a }));
  return { size: n, slots, solution, lasers };
}

export function createBoxes(seed: string, difficulty: DifficultyId = "normal"): Box[] {
  const rng = createRng(difficulty === "normal" ? `mirrors:${seed}` : `mirrors:${difficulty}:${seed}`);
  return BOARDS_BY[difficulty].map(([n, k]) => {
    for (;;) {
      const b = attempt(n, k, rng);
      if (b) return b;
    }
  });
}

/** Grid for the player's current setting. */
export const playerGrid = (b: Box, setting: readonly Mirror[]) => gridOf(b.size, b.slots, setting);

export function landed(b: Box, setting: readonly Mirror[]): boolean[] {
  const g = playerGrid(b, setting);
  return b.lasers.map((l) => trace(b.size, g, l.from).exit === l.to);
}

/** Solved: every slot holds a mirror and every laser lands on its target. */
export function isSolved(b: Box, setting: readonly Mirror[]): boolean {
  return setting.every((m) => m !== 0) && landed(b, setting).every(Boolean);
}

/** The slot a hint sets: the first one that is empty or wrong. */
export function hintSlot(b: Box, setting: readonly Mirror[]): number | null {
  const j = setting.findIndex((m, i) => m !== b.solution[i]);
  return j >= 0 ? j : null;
}

export const HINT_COST = 60;
export const parMs = (b: Box) => 10_000 + b.slots.length * 6_000 + b.lasers.length * 4_000;

export function scoreBox(b: Box, solved: boolean, ms: number, hints: number): PuzzleScore {
  return scorePuzzle({ solved, ms, parMs: parMs(b), mistakes: hints, mistakeCost: HINT_COST });
}
