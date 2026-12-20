import { comboMultiplier } from "@/games/kit/scoring";
import { wordsOf } from "@/games/kit/words-dict";
import { isClean, threeSet } from "@/games/kit/words-extra";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Tumble: letters keep dropping into six columns. Trace neighbouring letters (sideways, up, down or
 * diagonal) to spell words of three to five letters; they vanish and everything above falls. Keep the
 * well from filling up for two minutes.
 */

export const COLS = 6;
export const ROWS = 7;
export const TIME_MS = 120_000;
export const START_ROWS = 3;
/** Finding the next word within this long keeps the combo going. */
export const COMBO_MS = 6000;
export const WORD_POINTS: Record<number, number> = { 3: 20, 4: 50, 5: 100 };
export const SURVIVE_BONUS = 150;
export const EMPTY_CELL_BONUS = 10;

/** One letter bag: Scrabble-like, minus Q, a little more S. */
const BAG = "EEEEEEEEEEEEAAAAAAAAAIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSSUUUUDDDDGGGBBCCMMPPFFHHVWWYYKJXZ";

export interface Tile {
  id: number;
  ch: string;
}
/** Columns, bottom first. */
export type Board = Tile[][];

export interface Spawn {
  ch: string;
  /** 0..1, picks the column among those with room */
  roll: number;
}

export interface Tumble {
  initial: Board;
  stream: Spawn[];
}

export function createTumble(seed: string): Tumble {
  const rng = createRng(`tumble:${seed}`);
  const letters: string[] = [];
  const refill = () => letters.push(...rng.shuffle([...BAG]));
  const take = () => {
    if (!letters.length) refill();
    return letters.shift()!;
  };
  let id = 0;
  let initial: Board = Array.from({ length: COLS }, () => Array.from({ length: START_ROWS }, () => ({ id: ++id, ch: take() })));
  initial = rescue(initial, id + 1)?.board ?? initial;
  const stream: Spawn[] = Array.from({ length: 400 }, () => ({ ch: take(), roll: rng.next() }));
  return { initial, stream };
}

/** Milliseconds between drops at a moment in the game: 1.9 s at the start, down to 0.8 s at the end. */
export function dropInterval(elapsedMs: number): number {
  const t = Math.min(1, Math.max(0, elapsedMs / TIME_MS));
  return Math.round(1900 - 1100 * t);
}

/** Time of the k-th drop (k from 0). */
export function dropTimes(count: number): number[] {
  const out: number[] = [];
  let t = 1200;
  for (let k = 0; k < count; k++) {
    out.push(t);
    t += dropInterval(t);
  }
  return out;
}

/** Drop a letter into a column with room. Returns the new board, or null when every column is full. */
export function drop(board: Board, s: Spawn, id: number): { board: Board; col: number } | null {
  const open = board.flatMap((c, i) => (c.length < ROWS ? [i] : []));
  if (!open.length) return null;
  // Lower columns are a little likelier, so the well fills evenly rather than in one spike.
  const weights = open.map((c) => ROWS + 1 - board[c]!.length);
  const total = weights.reduce((a, b) => a + b, 0);
  let x = s.roll * total;
  let col = open[open.length - 1]!;
  for (let i = 0; i < open.length; i++) {
    x -= weights[i]!;
    if (x < 0) {
      col = open[i]!;
      break;
    }
  }
  return { board: board.map((c, i) => (i === col ? [...c, { id, ch: s.ch }] : c)), col };
}

export interface Pos {
  col: number;
  row: number;
}
export function positions(board: Board): Map<number, Pos> {
  const m = new Map<number, Pos>();
  board.forEach((c, col) => c.forEach((t, row) => m.set(t.id, { col, row })));
  return m;
}
export const touching = (a: Pos, b: Pos) => Math.max(Math.abs(a.col - b.col), Math.abs(a.row - b.row)) === 1;

/** Remove tiles; everything above falls. */
export const clear = (board: Board, ids: ReadonlySet<number>): Board => board.map((c) => c.filter((t) => !ids.has(t.id)));

export const filled = (board: Board) => board.reduce((n, c) => n + c.length, 0);

let dict: { words: Set<string>; prefixes: Set<string> } | null = null;
function dictionary() {
  if (dict) return dict;
  const words = new Set<string>();
  for (const w of threeSet()) words.add(w);
  for (const len of [4, 5] as const) for (const w of wordsOf(len, 2)) if (isClean(w)) words.add(w);
  const prefixes = new Set<string>();
  for (const w of words) for (let i = 1; i < w.length; i++) prefixes.add(w.slice(0, i));
  dict = { words, prefixes };
  return dict;
}
export const isTumbleWord = (w: string) => dictionary().words.has(w);

/** A path that spells a word on the board (longest found first), for the e2e bot and the "stuck?" hint. */
export function findWord(board: Board, minLen = 3, any = false): number[] | null {
  const { words, prefixes } = dictionary();
  const pos = positions(board);
  const at = new Map<string, Tile>();
  board.forEach((c, col) => c.forEach((t, row) => at.set(`${col},${row}`, t)));
  let best: number[] | null = null;
  const walk = (path: Tile[], word: string) => {
    if (word.length >= minLen && words.has(word) && (!best || path.length > best.length)) best = path.map((t) => t.id);
    if (word.length >= 5 || !prefixes.has(word)) return;
    const p = pos.get(path[path.length - 1]!.id)!;
    for (let dc = -1; dc <= 1; dc++)
      for (let dr = -1; dr <= 1; dr++) {
        const t = at.get(`${p.col + dc},${p.row + dr}`);
        if (!t || path.includes(t)) continue;
        walk([...path, t], word + t.ch);
      }
  };
  for (const t of at.values()) {
    walk([t], t.ch);
    if (best && (any || (best as number[]).length >= 5)) break;
  }
  return best;
}

export const hasWord = (board: Board) => findWord(board, 3, true) !== null;

/** Letters tried, in order, when the well needs a word. */
const RESCUE_LETTERS = "EASTRONILDUPMGCBHY";
/** Short words dropped into one column (read upwards) when no single letter can make a word. */
const PLANTS = ["SUN", "TEA", "OAK", "ARM", "CUP", "PEN", "OWL", "EGG", "RAT", "DOG"];

/**
 * The well must never be wordless: a long clear can leave a handful of letters that spell nothing.
 * Returns the board with the fewest extra tiles (ids from `nextId` up) that gives it a word: one letter
 * if any fits, else a short word dropped into the emptiest column. Null when the board already has a
 * word, or when there is no room left (the well is about to overflow anyway). Deterministic.
 */
export function rescue(board: Board, nextId: number): { board: Board; ids: number[] } | null {
  if (hasWord(board)) return null;
  const cols = board.map((c, i) => ({ i, h: c.length })).filter((c) => c.h < ROWS).sort((a, b) => a.h - b.h || a.i - b.i);
  for (const ch of RESCUE_LETTERS)
    for (const { i } of cols) {
      const b = board.map((c, j) => (j === i ? [...c, { id: nextId, ch }] : c));
      if (hasWord(b)) return { board: b, ids: [nextId] };
    }
  const col = cols.find((c) => c.h <= ROWS - 3);
  if (!col) return null;
  const word = PLANTS[(nextId + filled(board)) % PLANTS.length]!;
  const tiles = [...word].map((ch, k) => ({ id: nextId + k, ch }));
  return { board: board.map((c, j) => (j === col.i ? [...c, ...tiles] : c)), ids: tiles.map((t) => t.id) };
}

export interface Find extends RoundOutcome {
  word: string;
  base: number;
  multiplier: number;
  at: number;
}

export function scoreWord(word: string, at: number, streak: number): Find {
  const base = WORD_POINTS[word.length] ?? 0;
  const multiplier = comboMultiplier(streak);
  return { word, base, multiplier, at, points: Math.round(base * multiplier), quality: word.length >= 5 ? 1 : word.length === 4 ? 0.65 : 0.35 };
}

export function streakAt(finds: readonly Find[], now: number): number {
  let n = 0;
  let t = now;
  for (let i = finds.length - 1; i >= 0; i--) {
    if (t - finds[i]!.at > COMBO_MS) break;
    n++;
    t = finds[i]!.at;
  }
  return n;
}

export const surviveBonus = (board: Board) => SURVIVE_BONUS + EMPTY_CELL_BONUS * (COLS * ROWS - filled(board));

export function compactRounds(finds: readonly RoundOutcome[], max = 30): RoundOutcome[] {
  if (finds.length <= max) return finds.map(({ quality, points }) => ({ quality, points }));
  const out: RoundOutcome[] = [];
  const per = finds.length / max;
  for (let i = 0; i < max; i++) {
    const part = finds.slice(Math.floor(i * per), Math.floor((i + 1) * per));
    out.push({ points: part.reduce((t, r) => t + r.points, 0), quality: part.reduce((t, r) => t + r.quality, 0) / Math.max(1, part.length) });
  }
  return out;
}
