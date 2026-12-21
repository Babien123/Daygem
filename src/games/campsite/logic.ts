import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId } from "@/platform/types";
import { type PuzzleScore, scorePuzzle } from "@/games/kit/logic-score";

/**
 * Campsite: every tree gets exactly one tent on a square beside it (up, down, left or right).
 * Tents never touch each other, not even at a corner. The numbers outside the grid say how
 * many tents are in each row and column. Every puzzle has exactly one solution: the generator
 * only keeps layouts that `countSolutions` proves unique.
 */

/** Board sizes per difficulty; Normal is the daily. */
export const SIZES_BY: Record<DifficultyId, number[]> = { easy: [5, 6, 6], normal: [6, 7, 8], hard: [8, 8, 9] };

export interface Camp {
  size: number;
  /** Tree cells, row-major index. */
  trees: number[];
  /** Tent cells of the one solution, sorted. */
  tents: number[];
  rowCounts: number[];
  colCounts: number[];
}

export const neighbours4 = (n: number, i: number): number[] => {
  const r = Math.floor(i / n);
  const c = i % n;
  const out: number[] = [];
  if (r > 0) out.push(i - n);
  if (c < n - 1) out.push(i + 1);
  if (r < n - 1) out.push(i + n);
  if (c > 0) out.push(i - 1);
  return out;
};

export const neighbours8 = (n: number, i: number): number[] => {
  const r = Math.floor(i / n);
  const c = i % n;
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const rr = r + dr;
      const cc = c + dc;
      if (rr >= 0 && cc >= 0 && rr < n && cc < n) out.push(rr * n + cc);
    }
  return out;
};

/** True when every tent can be paired with its own neighbouring tree (bipartite matching). */
export function matches(n: number, trees: readonly number[], tents: readonly number[]): boolean {
  if (trees.length !== tents.length) return false;
  const treeIdx = new Map(trees.map((t, i) => [t, i]));
  const adj = tents.map((t) => neighbours4(n, t).flatMap((x) => (treeIdx.has(x) ? [treeIdx.get(x)!] : [])));
  const owner = Array<number>(trees.length).fill(-1);
  const tryTent = (k: number, seen: boolean[]): boolean => {
    for (const tr of adj[k]!) {
      if (seen[tr]) continue;
      seen[tr] = true;
      if (owner[tr] === -1 || tryTent(owner[tr]!, seen)) {
        owner[tr] = k;
        return true;
      }
    }
    return false;
  };
  return tents.every((_, k) => tryTent(k, Array<boolean>(trees.length).fill(false)));
}

/** Counts solutions of a tents puzzle, stopping at `limit`. */
export function countSolutions(n: number, trees: readonly number[], rowCounts: readonly number[], colCounts: readonly number[], limit = 2): number {
  const isTree = Array<boolean>(n * n).fill(false);
  trees.forEach((t) => (isTree[t] = true));
  const cand = Array.from({ length: n * n }, (_, i) => !isTree[i] && neighbours4(n, i).some((x) => isTree[x]));
  // Candidate cells left in each column at or below row r (for column pruning).
  const colLeft = Array.from({ length: n + 1 }, () => Array<number>(n).fill(0));
  for (let r = n - 1; r >= 0; r--) for (let c = 0; c < n; c++) colLeft[r]![c] = colLeft[r + 1]![c]! + (cand[r * n + c] ? 1 : 0);
  const tent = Array<boolean>(n * n).fill(false);
  const rowHas = Array<number>(n).fill(0);
  const colHas = Array<number>(n).fill(0);
  const placed: number[] = [];
  let count = 0;
  const go = (i: number) => {
    if (count >= limit) return;
    const r = Math.floor(i / n);
    const c = i % n;
    if (c === 0 && r > 0) {
      if (rowHas[r - 1] !== rowCounts[r - 1]) return;
      for (let cc = 0; cc < n; cc++) if (colHas[cc]! + colLeft[r]![cc]! < colCounts[cc]!) return;
    }
    if (i === n * n) {
      if (matches(n, trees, placed)) count++;
      return;
    }
    if (cand[i] && rowHas[r]! < rowCounts[r]! && colHas[c]! < colCounts[c]!) {
      const touch = (c > 0 && tent[i - 1]) || (r > 0 && (tent[i - n] || (c > 0 && tent[i - n - 1]) || (c < n - 1 && tent[i - n + 1])));
      if (!touch) {
        tent[i] = true;
        rowHas[r]!++;
        colHas[c]!++;
        placed.push(i);
        go(i + 1);
        placed.pop();
        tent[i] = false;
        rowHas[r]!--;
        colHas[c]!--;
      }
    }
    // Leaving it empty: the row must still be able to reach its count.
    let left = 0;
    for (let cc = c + 1; cc < n; cc++) if (cand[r * n + cc]) left++;
    if (rowHas[r]! + left >= rowCounts[r]!) go(i + 1);
  };
  go(0);
  return count;
}

function attempt(n: number, rng: Rng): Camp | null {
  const want = Math.round((n * n) / 4.6);
  const tent = Array<boolean>(n * n).fill(false);
  const tents: number[] = [];
  for (const i of rng.shuffle(Array.from({ length: n * n }, (_, k) => k))) {
    if (tents.length >= want) break;
    if (neighbours8(n, i).some((x) => tent[x])) continue;
    tent[i] = true;
    tents.push(i);
  }
  const taken = new Set(tents);
  const trees: number[] = [];
  for (const t of rng.shuffle(tents)) {
    const free = neighbours4(n, t).filter((x) => !taken.has(x));
    if (!free.length) return null;
    const tr = rng.pick(free);
    taken.add(tr);
    trees.push(tr);
  }
  const rowCounts = Array<number>(n).fill(0);
  const colCounts = Array<number>(n).fill(0);
  tents.forEach((t) => {
    rowCounts[Math.floor(t / n)]!++;
    colCounts[t % n]!++;
  });
  if (countSolutions(n, trees, rowCounts, colCounts) !== 1) return null;
  return { size: n, trees: [...trees].sort((a, b) => a - b), tents: [...tents].sort((a, b) => a - b), rowCounts, colCounts };
}

export function createCamps(seed: string, difficulty: DifficultyId = "normal"): Camp[] {
  const rng = createRng(difficulty === "normal" ? `campsite:${seed}` : `campsite:${difficulty}:${seed}`);
  return SIZES_BY[difficulty].map((n) => {
    for (;;) {
      const c = attempt(n, rng);
      if (c) return c;
    }
  });
}

/** 0 empty, 1 tent, 2 grass (the player's "no tent here" mark). */
export type Mark = 0 | 1 | 2;

export interface CampCheck {
  /** Tents that touch another tent, or have no tree beside them. */
  badTents: Set<number>;
  rowState: ("open" | "full" | "over")[];
  colState: ("open" | "full" | "over")[];
  solved: boolean;
}

export function check(p: Camp, marks: readonly Mark[]): CampCheck {
  const n = p.size;
  const trees = new Set(p.trees);
  const tents = marks.flatMap((m, i) => (m === 1 ? [i] : []));
  const isTent = new Set(tents);
  const badTents = new Set<number>();
  for (const t of tents) {
    if (neighbours8(n, t).some((x) => isTent.has(x)) || !neighbours4(n, t).some((x) => trees.has(x))) badTents.add(t);
  }
  const rows = Array<number>(n).fill(0);
  const cols = Array<number>(n).fill(0);
  tents.forEach((t) => {
    rows[Math.floor(t / n)]!++;
    cols[t % n]!++;
  });
  const st = (have: number, need: number) => (have === need ? "full" : have > need ? "over" : "open");
  const solved = tents.length === p.tents.length && p.tents.every((t) => isTent.has(t));
  return { badTents, rowState: rows.map((h, r) => st(h, p.rowCounts[r]!)), colState: cols.map((h, c) => st(h, p.colCounts[c]!)), solved };
}

/** A cell the hint button fixes: a wrongly placed tent first, then a missing tent. */
export function hintCell(p: Camp, marks: readonly Mark[]): number | null {
  const sol = new Set(p.tents);
  const wrong = marks.findIndex((m, i) => m === 1 && !sol.has(i));
  if (wrong >= 0) return wrong;
  const missing = p.tents.find((t) => marks[t] !== 1);
  return missing ?? null;
}

export const HINT_COST = 60;
export const parMs = (p: Camp) => 12_000 + p.tents.length * 6_500;

export function scoreCamp(p: Camp, solved: boolean, ms: number, hints: number): PuzzleScore {
  return scorePuzzle({ solved, ms, parMs: parMs(p), mistakes: hints, mistakeCost: HINT_COST });
}
