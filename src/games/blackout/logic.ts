import { speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Blackout: a square board of lights. Tapping a light flips it and its four neighbours. Turn them all off.
 * Every puzzle is made by pressing cells on a dark board, so it is always solvable. Presses commute and
 * pressing twice cancels, so the fewest presses (par) is the lightest solution of a linear system over
 * GF(2): solved exactly by elimination plus a search of the (tiny) null space. That works for any size.
 *
 * Difficulty (free play): easy 3×3, normal 4×4 (the daily), hard 5×5.
 */

export const HINT_COST = 50;
const SPEED: SpeedCurve = { max: 100, windowMs: 60_000, fastestMs: 4000, power: 1.3 };

export const SIZES: Record<DifficultyId, number> = { easy: 3, normal: 4, hard: 5 };
export const PARS_BY: Record<DifficultyId, number[]> = {
  easy: [2, 3, 4, 4, 5],
  normal: [3, 4, 5, 6, 7],
  hard: [5, 6, 7, 8, 9],
};
/** Normal (daily) pars, kept as a plain export. */
export const PARS = PARS_BY.normal;

export interface Board {
  n: number;
  cells: number;
  masks: number[];
}

const BOARDS = new Map<number, Board & { solve: (state: number) => number }>();

const popcount = (x: number) => {
  let c = 0;
  for (let v = x >>> 0; v; v &= v - 1) c++;
  return c;
};

export function board(n: number) {
  const cached = BOARDS.get(n);
  if (cached) return cached;
  const cells = n * n;
  const masks = Array.from({ length: cells }, (_, i) => {
    const x = i % n;
    const y = Math.floor(i / n);
    let m = 1 << i;
    if (x > 0) m |= 1 << (i - 1);
    if (x < n - 1) m |= 1 << (i + 1);
    if (y > 0) m |= 1 << (i - n);
    if (y < n - 1) m |= 1 << (i + n);
    return m;
  });
  // The press matrix is symmetric, so row i (which presses affect light i) equals masks[i].
  // Reduce [A | I] to find, for each light, which presses toggle exactly that pivot.
  const rows = masks.map((m, i) => ({ a: m, inv: 1 << i }));
  const pivotCol: number[] = [];
  let r = 0;
  for (let c = 0; c < cells && r < cells; c++) {
    let p = r;
    while (p < cells && !((rows[p]!.a >> c) & 1)) p++;
    if (p === cells) continue;
    [rows[r], rows[p]] = [rows[p]!, rows[r]!];
    for (let k = 0; k < cells; k++) if (k !== r && (rows[k]!.a >> c) & 1) {
      rows[k]!.a ^= rows[r]!.a;
      rows[k]!.inv ^= rows[r]!.inv;
    }
    pivotCol.push(c);
    r++;
  }
  const rank = r;
  // Null space of A: free columns.
  const pivots = new Set(pivotCol);
  const nullBasis: number[] = [];
  for (let f = 0; f < cells; f++) {
    if (pivots.has(f)) continue;
    let v = 1 << f;
    for (let k = 0; k < rank; k++) if ((rows[k]!.a >> f) & 1) v |= 1 << pivotCol[k]!;
    nullBasis.push(v);
  }
  const nullVecs = [0];
  for (const b of nullBasis) for (const v of [...nullVecs]) nullVecs.push(v ^ b);

  /** Lightest press set that clears `state`, or -1 if unsolvable. */
  const solve = (state: number): number => {
    // Apply the same row operations to the target.
    let x = 0;
    for (let k = 0; k < cells; k++) {
      let bit = 0;
      const inv = rows[k]!.inv;
      for (let j = 0; j < cells; j++) if ((inv >> j) & 1) bit ^= (state >> j) & 1;
      if (k >= rank) {
        if (bit) return -1;
      } else if (bit) x |= 1 << pivotCol[k]!;
    }
    let best = x;
    let bestW = popcount(x);
    for (const v of nullVecs) {
      const w = popcount(x ^ v);
      if (w < bestW) {
        best = x ^ v;
        bestW = w;
      }
    }
    return best;
  };
  const b = { n, cells, masks, solve };
  BOARDS.set(n, b);
  return b;
}

export const press = (b: Board, state: number, i: number) => state ^ b.masks[i]!;
export const isOn = (state: number, i: number) => ((state >> i) & 1) === 1;
export const litCount = (state: number) => popcount(state);

/** Fewest presses that clear the board (-1 if it can't be cleared). */
export function par(n: number, state: number): number {
  const s = board(n).solve(state);
  return s < 0 ? -1 : popcount(s);
}

export interface Puzzle {
  n: number;
  start: number;
  par: number;
}

export function createPuzzles(seed: string, difficulty: DifficultyId = "normal"): Puzzle[] {
  // Normal keeps its original seed text so daily boards never change.
  const rng = createRng(difficulty === "normal" ? `blackout:${seed}` : `blackout:${difficulty}:${seed}`);
  const n = SIZES[difficulty];
  const b = board(n);
  const seen = new Set<number>();
  return PARS_BY[difficulty].map((p) => {
    for (;;) {
      const cells = rng.shuffle(Array.from({ length: b.cells }, (_, i) => i)).slice(0, p);
      const start = cells.reduce((s, i) => press(b, s, i), 0);
      if (par(n, start) === p && !seen.has(start)) {
        seen.add(start);
        return { n, start, par: p };
      }
    }
  });
}

/** A shortest set of presses from this board. */
export function solution(n: number, state: number): number[] {
  const s = board(n).solve(state);
  const out: number[] = [];
  if (s <= 0) return out;
  for (let i = 0; i < n * n; i++) if ((s >> i) & 1) out.push(i);
  return out;
}

/** A press that brings the board one step closer to dark, or null if already dark. */
export function hintMove(n: number, state: number): number | null {
  return solution(n, state)[0] ?? null;
}

export interface Result extends RoundOutcome {
  solved: boolean;
  moves: number;
  par: number;
  hints: number;
  efficiency: number;
  speed: number;
}

export function scorePuzzle(solved: boolean, moves: number, par: number, ms: number, hints: number): Result {
  if (!solved) return { solved, moves, par, hints, efficiency: 0, speed: 0, points: 0, quality: 0 };
  const efficiency = Math.round(100 * Math.min(1, par / Math.max(1, moves)));
  const speed = speedBonus(ms, SPEED);
  const points = Math.max(50, 200 + efficiency + speed - hints * HINT_COST);
  return { solved, moves, par, hints, efficiency, speed, points, quality: Math.min(1, points / 400) };
}
