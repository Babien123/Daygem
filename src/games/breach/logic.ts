import { createRng } from "@/platform/rng";
import { type DuelOutcome, duelOutcome, tieBreak } from "@/games/kit/duel";

/*
 * Breach: two rows of pawns each on a 6x6 board. Step forward or diagonally
 * forward; capture only diagonally. First to get a pawn to the far row wins
 * (or take every enemy pawn). Each day two rocks (the same for everyone)
 * sit in the middle and block the way.
 * You start at the bottom (rows 4-5) and move up; the computer moves down.
 */

export const N = 6;
export const EMPTY = 0;
export const YOU = 1;
export const AI = 2;
export const ROCK = 3;
export type Cell = 0 | 1 | 2 | 3;
export type Side = 1 | 2;
export type Board = Cell[];
export interface Move {
  from: number;
  to: number;
  capture: boolean;
}
export const other = (p: Side): Side => (p === YOU ? AI : YOU);
export const xy = (i: number) => [i % N, Math.floor(i / N)] as const;
const dirOf = (p: Side) => (p === YOU ? -1 : 1);
const goalRow = (p: Side) => (p === YOU ? 0 : N - 1);

export function createSetup(seed: string): { board: Board; rocks: number[]; seed: string } {
  const rng = createRng(`breach:${seed}`);
  const board: Board = Array(N * N).fill(EMPTY);
  for (let x = 0; x < N; x++) {
    board[x] = AI;
    board[N + x] = AI;
    board[(N - 2) * N + x] = YOU;
    board[(N - 1) * N + x] = YOU;
  }
  // Two rocks in the middle rows, point-symmetric, so both sides face the same obstacle.
  const x = rng.int(0, N - 1);
  const a = 2 * N + x;
  const b = N * N - 1 - a;
  board[a] = ROCK;
  board[b] = ROCK;
  return { board, rocks: [a, b].sort((p, q) => p - q), seed };
}

export function movesFor(board: Board, p: Side): Move[] {
  const out: Move[] = [];
  const dy = dirOf(p);
  const o = other(p);
  for (let i = 0; i < N * N; i++) {
    if (board[i] !== p) continue;
    const [x, y] = xy(i);
    const ny = y + dy;
    if (ny < 0 || ny >= N) continue;
    for (const dx of [-1, 0, 1]) {
      const nx = x + dx;
      if (nx < 0 || nx >= N) continue;
      const j = ny * N + nx;
      const t = board[j];
      if (t === EMPTY) out.push({ from: i, to: j, capture: false });
      else if (dx !== 0 && t === o) out.push({ from: i, to: j, capture: true });
    }
  }
  return out;
}

export function apply(board: Board, m: Move): Board {
  const b = board.slice();
  b[m.to] = b[m.from]!;
  b[m.from] = EMPTY;
  return b;
}

export function count(board: Board) {
  let you = 0;
  let ai = 0;
  for (const v of board) {
    if (v === YOU) you++;
    else if (v === AI) ai++;
  }
  return { you, ai };
}

/** Winner, given that `toMove` is about to move. */
export function winner(board: Board, toMove: Side): Side | 0 {
  for (let x = 0; x < N; x++) {
    if (board[x] === YOU) return YOU;
    if (board[(N - 1) * N + x] === AI) return AI;
  }
  const c = count(board);
  if (!c.you) return AI;
  if (!c.ai) return YOU;
  if (!movesFor(board, toMove).length) return other(toMove);
  return 0;
}

function evaluate(board: Board, p: Side): number {
  let s = 0;
  for (let i = 0; i < N * N; i++) {
    const v = board[i];
    if (v !== YOU && v !== AI) continue;
    const [x, y] = xy(i);
    const adv = v === YOU ? N - 1 - y : y; // 0..5 rows advanced from home
    let val = 100 + adv * adv * 4;
    // Protected by a friend diagonally behind?
    const by = y - dirOf(v);
    if (by >= 0 && by < N) {
      if ((x > 0 && board[by * N + x - 1] === v) || (x < N - 1 && board[by * N + x + 1] === v)) val += 10;
    }
    // Home-row defenders matter.
    if (adv === 0) val += 8;
    s += v === p ? val : -val;
  }
  return s;
}

function ordered(board: Board, p: Side): Move[] {
  const ms = movesFor(board, p);
  return ms.sort((a, b) => Number(b.capture) - Number(a.capture) || (p === YOU ? a.to - b.to : b.to - a.to));
}

function negamax(board: Board, p: Side, depth: number, alpha: number, beta: number, ply: number, budget: { n: number }): number {
  budget.n--;
  const w = winner(board, p);
  if (w) return w === p ? 100000 - ply : -100000 + ply;
  // A pawn one step from home that can move there wins now.
  const g = goalRow(p) - dirOf(p);
  for (let x = 0; x < N; x++) if (board[g * N + x] === p) return 99000 - ply;
  if (depth <= 0 || budget.n <= 0) return evaluate(board, p);
  let best = -Infinity;
  for (const m of ordered(board, p)) {
    const v = -negamax(apply(board, m), other(p), depth - 1, -beta, -alpha, ply + 1, budget);
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best;
}

export const AI_DEPTH = 4;

export function aiMove(board: Board, seed: string, depth = AI_DEPTH, side: Side = AI): Move {
  const ms = ordered(board, side);
  let best = -Infinity;
  let pick = ms[0]!;
  const ply = board.reduce((a: number, v, i) => a + v * (i + 1), 0);
  for (const m of ms) {
    const b = apply(board, m);
    if (xy(m.to)[1] === goalRow(side)) return m;
    const v = -negamax(b, other(side), depth - 1, -Infinity, Infinity, 1, { n: 60000 / ms.length }) + tieBreak(seed, ply, m.from, m.to) * 4;
    if (v > best) (best = v), (pick = m);
  }
  return pick;
}

export function scoreGame(board: Board, toMove: Side): DuelOutcome & { you: number; ai: number } {
  const c = count(board);
  const w = winner(board, toMove);
  const deepest = board.reduce((a: number, v, i) => (v === YOU ? Math.max(a, N - 1 - xy(i)[1]) : a), 0);
  const result = w === YOU ? "win" : w === AI ? "loss" : "draw";
  return { ...duelOutcome(result, 30 * c.you + 15 * (12 - c.ai), (12 - c.ai) * 25 + deepest * 15), ...c };
}
