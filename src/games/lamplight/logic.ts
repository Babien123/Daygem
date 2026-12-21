import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId } from "@/platform/types";
import { type PuzzleScore, scorePuzzle } from "@/games/kit/logic-score";

/**
 * Lamplight: put lamps on empty squares so every empty square is lit. A lamp lights its own
 * square and shines along its row and column until a wall stops it. No lamp may shine on
 * another lamp, and a numbered wall touches (up, down, left, right) exactly that many lamps.
 * Every puzzle has exactly one solution, proven by `countSolutions`.
 */

/** Cell values: EMPTY, a plain wall, or a numbered wall 0..4. */
export const EMPTY = -1;
export const WALL = 5;

/** [size, numbered walls kept: share of walls that keep their number when it isn't needed]. */
export const BOARDS_BY: Record<DifficultyId, [number, number][]> = {
  easy: [[6, 0.75], [6, 0.6], [7, 0.55]],
  normal: [[7, 0.45], [7, 0.3], [8, 0.25]],
  hard: [[8, 0.2], [9, 0.12], [9, 0.05]],
};

export interface Lamps {
  size: number;
  /** EMPTY, WALL or a number 0..4 per cell, row-major. */
  cells: number[];
  /** Lamp cells of the one solution, sorted. */
  lamps: number[];
}

const DIRS: [number, number][] = [[-1, 0], [0, 1], [1, 0], [0, -1]];

/** For each empty cell, the empty cells it can see along its row and column (not itself). */
export function sightLines(n: number, cells: readonly number[]): number[][] {
  return cells.map((v, i) => {
    if (v !== EMPTY) return [];
    const out: number[] = [];
    const r = Math.floor(i / n);
    const c = i % n;
    for (const [dr, dc] of DIRS) {
      let rr = r + dr;
      let cc = c + dc;
      while (rr >= 0 && cc >= 0 && rr < n && cc < n && cells[rr * n + cc] === EMPTY) {
        out.push(rr * n + cc);
        rr += dr;
        cc += dc;
      }
    }
    return out;
  });
}

export function orth(n: number, i: number): number[] {
  const r = Math.floor(i / n);
  const c = i % n;
  return DIRS.flatMap(([dr, dc]) => {
    const rr = r + dr;
    const cc = c + dc;
    return rr >= 0 && cc >= 0 && rr < n && cc < n ? [rr * n + cc] : [];
  });
}

/** Counts solutions, stopping at `limit`. Branches on the unlit cell with the fewest ways to be lit. */
export function countSolutions(n: number, cells: readonly number[], limit = 2): number {
  const N = n * n;
  const sight = sightLines(n, cells);
  const numbered = cells.flatMap((v, i) => (v >= 0 && v <= 4 ? [i] : []));
  const around = numbered.map((w) => orth(n, w).filter((x) => cells[x] === EMPTY));
  const empties = cells.flatMap((v, i) => (v === EMPTY ? [i] : []));
  const lamp = new Uint8Array(N);
  const forbid = new Uint8Array(N);
  const lit = new Uint16Array(N);
  let count = 0;

  const place = (c: number, d: 1 | -1) => {
    lamp[c] = d === 1 ? 1 : 0;
    lit[c]! += d;
    for (const x of sight[c]!) lit[x]! += d;
  };

  const go = () => {
    if (count >= limit) return;
    for (let k = 0; k < numbered.length; k++) {
      const need = cells[numbered[k]!]!;
      let have = 0;
      let free = 0;
      for (const x of around[k]!) {
        if (lamp[x]) have++;
        else if (!forbid[x] && !lit[x]) free++;
      }
      if (have > need || have + free < need) return;
    }
    let best = -1;
    let bestOpts: number[] | null = null;
    for (const e of empties) {
      if (lit[e]) continue;
      const opts: number[] = [];
      if (!forbid[e]) opts.push(e);
      for (const x of sight[e]!) if (!forbid[x] && !lit[x]) opts.push(x);
      if (!opts.length) return;
      if (!bestOpts || opts.length < bestOpts.length) {
        best = e;
        bestOpts = opts;
        if (opts.length === 1) break;
      }
    }
    if (best < 0) {
      for (let k = 0; k < numbered.length; k++) {
        let have = 0;
        for (const x of around[k]!) if (lamp[x]) have++;
        if (have !== cells[numbered[k]!]) return;
      }
      count++;
      return;
    }
    const undo: number[] = [];
    for (const o of bestOpts!) {
      place(o, 1);
      go();
      place(o, -1);
      if (count >= limit) break;
      forbid[o] = 1;
      undo.push(o);
    }
    for (const o of undo) forbid[o] = 0;
  };
  go();
  return count;
}

function walls(n: number, rng: Rng): number[] {
  const cells = Array<number>(n * n).fill(EMPTY);
  const density = rng.range(0.18, 0.24);
  // 180° rotational symmetry, like a printed puzzle.
  for (let i = 0; i < Math.ceil((n * n) / 2); i++) {
    if (rng.next() < density) {
      cells[i] = WALL;
      cells[n * n - 1 - i] = WALL;
    }
  }
  return cells;
}

function attempt(n: number, keep: number, rng: Rng): Lamps | null {
  const cells = walls(n, rng);
  const sight = sightLines(n, cells);
  const lit = Array<boolean>(n * n).fill(false);
  const lamps: number[] = [];
  for (const i of rng.shuffle(cells.flatMap((v, k) => (v === EMPTY ? [k] : [])))) {
    if (lit[i]) continue;
    lamps.push(i);
    lit[i] = true;
    for (const x of sight[i]!) lit[x] = true;
  }
  if (lamps.length < n) return null;
  const isLamp = new Set(lamps);
  const full = cells.map((v, i) => (v === WALL ? orth(n, i).filter((x) => isLamp.has(x)).length : v));
  if (countSolutions(n, full) !== 1) return null;
  // Take numbers away while the solution stays unique; keep a share of the spare ones.
  const out = [...full];
  for (const w of rng.shuffle(out.flatMap((v, i) => (v >= 0 && v <= 4 ? [i] : [])))) {
    if (rng.next() < keep) continue;
    const was = out[w]!;
    out[w] = WALL;
    if (countSolutions(n, out) !== 1) out[w] = was;
  }
  return { size: n, cells: out, lamps: [...lamps].sort((a, b) => a - b) };
}

export function createBoards(seed: string, difficulty: DifficultyId = "normal"): Lamps[] {
  const rng = createRng(difficulty === "normal" ? `lamplight:${seed}` : `lamplight:${difficulty}:${seed}`);
  return BOARDS_BY[difficulty].map(([n, keep]) => {
    for (;;) {
      const b = attempt(n, keep, rng);
      if (b) return b;
    }
  });
}

/** 0 empty, 1 lamp, 2 dot (the player's "no lamp here" mark). */
export type Mark = 0 | 1 | 2;

export interface LampCheck {
  /** How many lamps light each cell. */
  lit: number[];
  /** Lamps that shine on another lamp. */
  clash: Set<number>;
  /** Per numbered wall: lamps touching it vs its number. */
  wallState: Map<number, "open" | "full" | "over">;
  solved: boolean;
  litCount: number;
  empties: number;
}

export function check(p: Lamps, marks: readonly Mark[]): LampCheck {
  const n = p.size;
  const sight = sightLines(n, p.cells);
  const lit = Array<number>(n * n).fill(0);
  const clash = new Set<number>();
  marks.forEach((m, i) => {
    if (m !== 1 || p.cells[i] !== EMPTY) return;
    lit[i]!++;
    for (const x of sight[i]!) {
      lit[x]!++;
      if (marks[x] === 1) clash.add(i);
    }
  });
  const wallState = new Map<number, "open" | "full" | "over">();
  let wallsOk = true;
  p.cells.forEach((v, i) => {
    if (v < 0 || v > 4) return;
    const have = orth(n, i).filter((x) => marks[x] === 1).length;
    wallState.set(i, have === v ? "full" : have > v ? "over" : "open");
    if (have !== v) wallsOk = false;
  });
  const empties = p.cells.filter((v) => v === EMPTY).length;
  const litCount = p.cells.filter((v, i) => v === EMPTY && lit[i]! > 0).length;
  return { lit, clash, wallState, solved: wallsOk && clash.size === 0 && litCount === empties, litCount, empties };
}

/** The cell a hint fixes: a wrong lamp first, then a missing one. */
export function hintCell(p: Lamps, marks: readonly Mark[]): number | null {
  const sol = new Set(p.lamps);
  const wrong = marks.findIndex((m, i) => m === 1 && !sol.has(i));
  if (wrong >= 0) return wrong;
  return p.lamps.find((l) => marks[l] !== 1) ?? null;
}

export const HINT_COST = 60;
export const parMs = (p: Lamps) => 15_000 + p.lamps.length * 7_000;

export function scoreBoard(p: Lamps, solved: boolean, ms: number, hints: number): PuzzleScore {
  return scorePuzzle({ solved, ms, parMs: parMs(p), mistakes: hints, mistakeCost: HINT_COST });
}
