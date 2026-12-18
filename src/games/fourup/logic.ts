import { createRng } from "@/platform/rng";
import { type DuelOutcome, duelOutcome, tieBreak } from "@/games/kit/duel";

/*
 * Four Up: drop discs into a 7x6 frame, four in a row wins. You always start.
 * Each day two stones sit in the frame (the same for everyone), so the opening
 * theory changes daily. The computer searches 5 moves ahead.
 */

export const COLS = 7;
export const ROWS = 6;
export const EMPTY = 0;
export const YOU = 1;
export const AI = 2;
export const STONE = 3;
export type Cell = 0 | 1 | 2 | 3;
export type Side = 1 | 2;
/** Row 0 is the bottom. Index = row * COLS + col. */
export type Board = Cell[];
export const at = (c: number, r: number) => r * COLS + c;
export const other = (p: Side): Side => (p === YOU ? AI : YOU);

export interface Setup {
  board: Board;
  stones: number[];
  seed: string;
}

export function createSetup(seed: string): Setup {
  const rng = createRng(`fourup:${seed}`);
  const board: Board = Array(COLS * ROWS).fill(EMPTY);
  // Two stones, mirrored left-right so neither side of the frame is favoured.
  const c = rng.pick([0, 1, 2]);
  const r = rng.int(0, 2);
  const stones = [at(c, r), at(COLS - 1 - c, r)];
  for (const i of stones) board[i] = STONE;
  // A stone needs support: fill under it with stones too, so nothing floats.
  for (const i of [...stones]) {
    const col = i % COLS;
    for (let rr = 0; rr < Math.floor(i / COLS); rr++) if (board[at(col, rr)] === EMPTY) (board[at(col, rr)] = STONE), stones.push(at(col, rr));
  }
  return { board, stones: stones.sort((a, b) => a - b), seed };
}

/** Lowest free row in a column, or -1 when full. */
export function dropRow(board: Board, col: number): number {
  for (let r = 0; r < ROWS; r++) if (board[at(col, r)] === EMPTY) return r;
  return -1;
}

export function legalCols(board: Board): number[] {
  const out: number[] = [];
  for (let c = 0; c < COLS; c++) if (dropRow(board, c) >= 0) out.push(c);
  return out;
}

export function drop(board: Board, col: number, p: Side): { board: Board; at: number } {
  const r = dropRow(board, col);
  if (r < 0) throw new Error("column full");
  const next = board.slice();
  next[at(col, r)] = p;
  return { board: next, at: at(col, r) };
}

/** All windows of four cells (horizontal, vertical, both diagonals). */
export const WINDOWS: number[][] = (() => {
  const out: number[][] = [];
  const dirs = [[1, 0], [0, 1], [1, 1], [1, -1]] as const;
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      for (const [dc, dr] of dirs) {
        const cells: number[] = [];
        for (let k = 0; k < 4; k++) {
          const cc = c + dc * k;
          const rr = r + dr * k;
          if (cc < 0 || rr < 0 || cc >= COLS || rr >= ROWS) break;
          cells.push(at(cc, rr));
        }
        if (cells.length === 4) out.push(cells);
      }
  return out;
})();

export function winLine(board: Board): { side: Side; cells: number[] } | null {
  for (const w of WINDOWS) {
    const v = board[w[0]!];
    if ((v === YOU || v === AI) && w.every((i) => board[i] === v)) return { side: v, cells: w };
  }
  return null;
}

export function isFull(board: Board) {
  return legalCols(board).length === 0;
}

const ORDER = [3, 2, 4, 1, 5, 0, 6];

function evaluate(board: Board, p: Side): number {
  const o = other(p);
  let s = 0;
  for (const w of WINDOWS) {
    let mine = 0;
    let theirs = 0;
    let blocked = false;
    for (const i of w) {
      const v = board[i];
      if (v === p) mine++;
      else if (v === o) theirs++;
      else if (v === STONE) blocked = true;
    }
    if (blocked || (mine && theirs)) continue;
    if (mine === 3) s += 40;
    else if (mine === 2) s += 6;
    else if (mine === 1) s += 1;
    if (theirs === 3) s -= 44;
    else if (theirs === 2) s -= 6;
    else if (theirs === 1) s -= 1;
  }
  for (let r = 0; r < ROWS; r++) {
    const v = board[at(3, r)];
    if (v === p) s += 4;
    else if (v === o) s -= 4;
  }
  return s;
}

function negamax(board: Board, depth: number, alpha: number, beta: number, p: Side, ply: number): number {
  const cols = legalCols(board);
  if (!cols.length) return 0;
  // Immediate win?
  for (const c of cols) {
    const b = drop(board, c, p).board;
    if (winLine(b)) return 100000 - ply;
  }
  if (depth === 0) return evaluate(board, p);
  let best = -Infinity;
  for (const c of ORDER) {
    if (!cols.includes(c)) continue;
    const b = drop(board, c, p).board;
    const v = -negamax(b, depth - 1, -beta, -alpha, other(p), ply + 1);
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best;
}

export const AI_DEPTH = 5;

/** The computer's column. Same board and day always gives the same answer. */
export function aiMove(board: Board, seed: string, depth = AI_DEPTH, side: Side = AI): number {
  const cols = legalCols(board);
  let best = -Infinity;
  let pick = cols[0]!;
  const ply = board.filter((v) => v === YOU || v === AI).length;
  for (const c of ORDER) {
    if (!cols.includes(c)) continue;
    const b = drop(board, c, side).board;
    if (winLine(b)) return c;
    const v = -negamax(b, depth - 1, -Infinity, Infinity, other(side), 1) + tieBreak(seed, ply, c) * 2;
    if (v > best) (best = v), (pick = c);
  }
  return pick;
}

export function scoreGame(board: Board): DuelOutcome & { winner: Side | 0; cells: number[] } {
  const w = winLine(board);
  const mine = board.filter((v) => v === YOU).length;
  const empty = board.filter((v) => v === EMPTY).length;
  if (w?.side === YOU) return { ...duelOutcome("win", 120 + empty * 12, 0), winner: YOU, cells: w.cells };
  if (w?.side === AI) return { ...duelOutcome("loss", 0, mine * 12), winner: AI, cells: w.cells };
  if (!empty || isFull(board)) return { ...duelOutcome("draw", 0, 0), winner: 0, cells: [] };
  return { ...duelOutcome("loss", 0, mine * 12), winner: 0, cells: [] };
}

export const isOver = (board: Board) => !!winLine(board) || isFull(board);
