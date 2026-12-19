import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId } from "@/platform/types";
import { type PuzzleScore, scorePuzzle } from "@/games/kit/logic-score";
import { BANK } from "./bank";

/**
 * Gridlock: slide the blocks along their own direction to get the gem block (always block 0,
 * horizontal, on row EXIT_ROW) out of the gap on the right. A move is one block sliding any
 * distance. Every board is picked from a full breadth-first search of its state space, so its
 * par is the true minimum number of moves.
 */

export const SIZE = 6;
export const EXIT_ROW = 2;
/** Optimal move counts per board, by difficulty. Normal is the daily. */
export const PARS_BY: Record<DifficultyId, number[]> = { easy: [3, 5, 7, 9], normal: [5, 8, 11, 13], hard: [9, 12, 15, 18] };

export interface Block {
  horiz: boolean;
  len: number;
  /** The row of a horizontal block, the column of a vertical one. */
  line: number;
}

export interface Puzzle {
  blocks: Block[];
  /** Start position of each block: its column if horizontal, its row if vertical. */
  start: number[];
  par: number;
  /** One shortest solution: [block, new position] per move. */
  path: [number, number][];
}

const P = [1, 5, 25, 125, 625, 3125, 15625, 78125, 390625, 1953125, 9765625, 48828125, 244140625];
export const encode = (pos: readonly number[]) => pos.reduce((a, p, i) => a + p * P[i]!, 0);
export const decode = (key: number, n: number) => Array.from({ length: n }, (_, i) => Math.floor(key / P[i]!) % 5);

/** Cell index → block index (or -1). */
export function occupancy(blocks: readonly Block[], pos: readonly number[]): Int8Array {
  const g = new Int8Array(SIZE * SIZE).fill(-1);
  blocks.forEach((b, i) => {
    for (let k = 0; k < b.len; k++) {
      const r = b.horiz ? b.line : pos[i]! + k;
      const c = b.horiz ? pos[i]! + k : b.line;
      g[r * SIZE + c] = i;
    }
  });
  return g;
}

/** How far block i can slide: [lowest position, highest position]. */
export function range(blocks: readonly Block[], pos: readonly number[], i: number, occ = occupancy(blocks, pos)): [number, number] {
  const b = blocks[i]!;
  const at = (p: number) => (b.horiz ? b.line * SIZE + p : p * SIZE + b.line);
  let lo = pos[i]!;
  while (lo - 1 >= 0 && occ[at(lo - 1)] === -1) lo--;
  let hi = pos[i]!;
  while (hi + b.len < SIZE && occ[at(hi + b.len)] === -1) hi++;
  return [lo, hi];
}

const scratchPos: number[] = [];
const scratchOcc = new Int8Array(SIZE * SIZE);
function neighbours(blocks: readonly Block[], key: number, out: number[]) {
  out.length = 0;
  const n = blocks.length;
  const occ = scratchOcc;
  occ.fill(-1);
  for (let i = 0, k = key; i < n; i++, k = Math.floor(k / 5)) {
    const p = k % 5;
    scratchPos[i] = p;
    const b = blocks[i]!;
    for (let j = 0; j < b.len; j++) occ[b.horiz ? b.line * SIZE + p + j : (p + j) * SIZE + b.line] = i;
  }
  for (let i = 0; i < n; i++) {
    const b = blocks[i]!;
    const p0 = scratchPos[i]!;
    const step = b.horiz ? 1 : SIZE;
    const base = b.horiz ? b.line * SIZE : b.line;
    for (let p = p0 - 1; p >= 0 && occ[base + p * step] === -1; p--) out.push(key + (p - p0) * P[i]!);
    for (let p = p0 + 1; p + b.len - 1 < SIZE && occ[base + (p + b.len - 1) * step] === -1; p++) out.push(key + (p - p0) * P[i]!);
  }
}

export const isSolved = (pos: readonly number[]) => pos[0] === SIZE - 2;

function randomLayout(rng: Rng, count: number): { blocks: Block[]; pos: number[] } {
  const blocks: Block[] = [{ horiz: true, len: 2, line: EXIT_ROW }];
  const pos = [rng.int(0, 1)];
  for (let tries = 0; blocks.length < count && tries < 300; tries++) {
    // Early blocks are vertical blockers across the exit row; the rest are anywhere.
    const blocker = blocks.length <= 2;
    const horiz = blocker ? false : rng.next() < 0.5;
    const len = rng.next() < 0.7 ? 2 : 3;
    const line = blocker ? rng.int(2, SIZE - 1) : rng.int(0, SIZE - 1);
    if (horiz && line === EXIT_ROW) continue;
    const p = rng.int(0, SIZE - len);
    const occ = occupancy(blocks, pos);
    let free = true;
    for (let k = 0; k < len; k++) {
      const cell = horiz ? line * SIZE + p + k : (p + k) * SIZE + line;
      if (occ[cell] !== -1) free = false;
    }
    if (!free) continue;
    blocks.push({ horiz, len, line });
    pos.push(p);
  }
  return { blocks, pos };
}

/** Explores the whole state space reachable from a layout; returns each state's distance to a solve. */
function explore(blocks: readonly Block[], start: number, cap = 3500): { keys: number[]; dist: Map<number, number> } | null {
  const index = new Map<number, number>([[start, 0]]);
  const keys = [start];
  const adj: number[][] = [];
  const nb: number[] = [];
  for (let h = 0; h < keys.length; h++) {
    neighbours(blocks, keys[h]!, nb);
    const list: number[] = [];
    for (const k of nb) {
      let j = index.get(k);
      if (j === undefined) {
        j = keys.length;
        index.set(k, j);
        keys.push(k);
        if (keys.length > cap) return null;
      }
      list.push(j);
    }
    adj.push(list);
  }
  const d = new Int32Array(keys.length).fill(-1);
  const queue: number[] = [];
  keys.forEach((k, j) => {
    if (k % 5 === SIZE - 2) {
      d[j] = 0;
      queue.push(j);
    }
  });
  if (!queue.length) return null;
  for (let h = 0; h < queue.length; h++) {
    const j = queue[h]!;
    for (const x of adj[j]!)
      if (d[x] === -1) {
        d[x] = d[j]! + 1;
        queue.push(x);
      }
  }
  const dist = new Map<number, number>();
  keys.forEach((k, j) => d[j]! >= 0 && dist.set(k, d[j]!));
  return { keys, dist };
}

/** A shortest solution from `key`, following the distance map downhill. */
function pathFrom(blocks: readonly Block[], key: number, dist: Map<number, number>): [number, number][] {
  const out: [number, number][] = [];
  const nb: number[] = [];
  let k = key;
  while (dist.get(k)! > 0) {
    neighbours(blocks, k, nb);
    const next = nb.find((x) => dist.get(x) === dist.get(k)! - 1)!;
    const a = decode(k, blocks.length);
    const b = decode(next, blocks.length);
    const i = a.findIndex((v, j) => v !== b[j]);
    out.push([i, b[i]!]);
    k = next;
  }
  return out;
}

/** Bank strings: two characters per block, block 0 first: a letter for its shape and line, a digit for its start. */
export function encodeBoard(blocks: readonly Block[], start: readonly number[]): string {
  return blocks.map((b, i) => String.fromCharCode(97 + (b.horiz ? 12 : 0) + (b.len - 2) * 6 + b.line) + start[i]).join("");
}
export function decodeBoard(code: string): { blocks: Block[]; start: number[] } {
  const blocks: Block[] = [];
  const start: number[] = [];
  for (let i = 0; i < code.length; i += 2) {
    const v = code.charCodeAt(i) - 97;
    blocks.push({ horiz: v >= 12, len: 2 + Math.floor((v % 12) / 6), line: v % 6 });
    start.push(Number(code[i + 1]));
  }
  return { blocks, start };
}

/** Solves a board exactly: its optimal move count and one shortest path (null if unsolvable or too big). */
export function solve(blocks: readonly Block[], start: readonly number[]): { par: number; path: [number, number][] } | null {
  const key = encode(start);
  const res = explore(blocks, key, 60000);
  const d = res?.dist.get(key);
  if (!res || d === undefined) return null;
  return { par: d, path: pathFrom(blocks, key, res.dist) };
}

/**
 * Offline bank builder (see bank.build.ts): explores one random dense layout and keeps one start
 * state per wanted par, with the gem as far from the exit as possible.
 */
export function harvest(rng: Rng, pars: readonly number[]): Map<number, string> {
  const out = new Map<number, string>();
  const { blocks, pos } = randomLayout(rng, rng.int(9, 14));
  const res = explore(blocks, encode(pos));
  if (!res) return out;
  for (const par of pars) {
    const at = res.keys.filter((k) => res.dist.get(k) === par);
    if (!at.length) continue;
    const leftmost = Math.min(...at.map((k) => k % 5));
    const pick = rng.pick(at.filter((k) => k % 5 === leftmost));
    out.set(par, encodeBoard(blocks, decode(pick, blocks.length)));
  }
  return out;
}

export function createPuzzles(seed: string, difficulty: DifficultyId = "normal"): Puzzle[] {
  const rng = createRng(`gridlock:${difficulty}:${seed}`);
  return PARS_BY[difficulty].map((par) => {
    for (const code of rng.shuffle(BANK[par] ?? []).slice(0, 6)) {
      const { blocks, start } = decodeBoard(code);
      const sol = solve(blocks, start);
      if (sol && sol.par === par) return { blocks, start, par, path: sol.path };
    }
    // Never expected (the bank is checked by tests): a tiny two-move board.
    return { blocks: [{ horiz: true, len: 2, line: EXIT_ROW }, { horiz: false, len: 3, line: 4 }], start: [0, 0], par: 2, path: [[1, 3], [0, 4]] };
  });
}

/** Par time: a little over five seconds per optimal move. */
export const parMs = (par: number) => 12_000 + par * 5500;
export const EFFICIENCY_MAX = 150;

export interface GridlockScore extends PuzzleScore {
  moves: number;
  par: number;
}

/** 200 solved + up to 150 for matching par (less for each extra move) + up to 300 for speed. */
export function scoreGridlock(solved: boolean, moves: number, par: number, ms: number): GridlockScore {
  const over = Math.max(0, moves - par);
  const bonus = solved ? Math.round(EFFICIENCY_MAX * Math.max(0, 1 - over / Math.max(4, par))) : 0;
  return { ...scorePuzzle({ solved, ms, parMs: parMs(par), bonus, bonusMax: EFFICIENCY_MAX }), moves, par };
}
