import { createRng } from "@/platform/rng";

/*
 * Turncoat: a flip-the-line duel on a 6x6 board against the computer.
 * Each day the board has two rocks (same for everyone) that block lines and
 * change which edges are safe, so the shape of the game shifts daily.
 */

export const N = 6;
export const EMPTY = 0;
export const YOU = 1;
export const AI = 2;
export const ROCK = 3;
export type Cell = 0 | 1 | 2 | 3;
export type Side = 1 | 2;
export type Board = Cell[];

const DIRS = [
  [1, 0], [-1, 0], [0, 1], [0, -1],
  [1, 1], [1, -1], [-1, 1], [-1, -1],
] as const;

export const other = (p: Side): Side => (p === YOU ? AI : YOU);
export const xy = (i: number) => [i % N, Math.floor(i / N)] as const;

export interface Setup {
  board: Board;
  rocks: number[];
  /** Seed for the computer's tie-breaks, so a day plays the same for everyone. */
  aiSeed: string;
}

/** Rocks sit on edge squares (never corners), as a point-symmetric pair. */
export function createSetup(seed: string): Setup {
  const rng = createRng(`turncoat:${seed}`);
  const board: Board = Array(N * N).fill(EMPTY);
  const c = N / 2;
  board[(c - 1) * N + (c - 1)] = AI;
  board[c * N + c] = AI;
  board[(c - 1) * N + c] = YOU;
  board[c * N + (c - 1)] = YOU;
  const edge: number[] = [];
  for (let i = 0; i < N * N; i++) {
    const [x, y] = xy(i);
    const onEdge = x === 0 || y === 0 || x === N - 1 || y === N - 1;
    const corner = (x === 0 || x === N - 1) && (y === 0 || y === N - 1);
    if (onEdge && !corner) edge.push(i);
  }
  const a = rng.pick(edge);
  const b = N * N - 1 - a;
  board[a] = ROCK;
  board[b] = ROCK;
  return { board, rocks: [a, b].sort((p, q) => p - q), aiSeed: seed };
}

/** Squares that would flip if `p` plays at `i` (empty list = illegal). */
export function flipsFor(board: Board, i: number, p: Side): number[] {
  if (board[i] !== EMPTY) return [];
  const [x0, y0] = xy(i);
  const opp = other(p);
  const out: number[] = [];
  for (const [dx, dy] of DIRS) {
    const line: number[] = [];
    let x = x0 + dx;
    let y = y0 + dy;
    while (x >= 0 && y >= 0 && x < N && y < N && board[y * N + x] === opp) {
      line.push(y * N + x);
      x += dx;
      y += dy;
    }
    if (line.length && x >= 0 && y >= 0 && x < N && y < N && board[y * N + x] === p) out.push(...line);
  }
  return out;
}

export function legalMoves(board: Board, p: Side): number[] {
  const out: number[] = [];
  for (let i = 0; i < N * N; i++) if (board[i] === EMPTY && flipsFor(board, i, p).length) out.push(i);
  return out;
}

export function play(board: Board, i: number, p: Side): { board: Board; flipped: number[] } {
  const flipped = flipsFor(board, i, p);
  if (!flipped.length) throw new Error(`illegal move ${i}`);
  const next = board.slice();
  next[i] = p;
  for (const f of flipped) next[f] = p;
  return { board: next, flipped };
}

export function count(board: Board): { you: number; ai: number; empty: number } {
  let you = 0;
  let ai = 0;
  let empty = 0;
  for (const c of board) {
    if (c === YOU) you++;
    else if (c === AI) ai++;
    else if (c === EMPTY) empty++;
  }
  return { you, ai, empty };
}

export function isOver(board: Board): boolean {
  return !legalMoves(board, YOU).length && !legalMoves(board, AI).length;
}

/*
 * Square values. Corners are gold, the squares next to them are poison until
 * the corner is taken. Rocks act like walls, so a square beside a rock on the
 * edge becomes a little safer (it can't be outflanked along that line).
 */
const BASE = [
  [100, -25, 10, 10, -25, 100],
  [-25, -40, -2, -2, -40, -25],
  [10, -2, 1, 1, -2, 10],
  [10, -2, 1, 1, -2, 10],
  [-25, -40, -2, -2, -40, -25],
  [100, -25, 10, 10, -25, 100],
];
const CORNERS = [
  { c: 0, near: [1, N, N + 1] },
  { c: N - 1, near: [N - 2, 2 * N - 1, 2 * N - 2] },
  { c: N * (N - 1), near: [N * (N - 2), N * (N - 1) + 1, N * (N - 2) + 1] },
  { c: N * N - 1, near: [N * N - 2, N * (N - 1) - 1, N * (N - 1) - 2] },
];

export function evaluate(board: Board, p: Side): number {
  const opp = other(p);
  let pos = 0;
  for (let i = 0; i < N * N; i++) {
    const c = board[i];
    if (c !== YOU && c !== AI) continue;
    const [x, y] = xy(i);
    let w = BASE[y]![x]!;
    // Once a corner is owned, its neighbours are no longer a gift.
    for (const k of CORNERS) if (k.near.includes(i) && board[k.c] !== EMPTY) w = 8;
    pos += c === p ? w : -w;
  }
  const { empty } = count(board);
  const mob = legalMoves(board, p).length - legalMoves(board, opp).length;
  const { you, ai } = count(board);
  const discs = p === YOU ? you - ai : ai - you;
  // Late in the game, discs are what count.
  const late = empty <= 8;
  return pos + mob * 6 + (late ? discs * 12 : -discs);
}

function search(board: Board, toMove: Side, me: Side, depth: number, alpha: number, beta: number): number {
  if (depth === 0) return evaluate(board, me);
  const moves = legalMoves(board, toMove);
  if (!moves.length) {
    if (!legalMoves(board, other(toMove)).length) {
      const { you, ai } = count(board);
      const d = me === YOU ? you - ai : ai - you;
      return d > 0 ? 10_000 + d : d < 0 ? -10_000 + d : 0;
    }
    return search(board, other(toMove), me, depth - 1, alpha, beta);
  }
  if (toMove === me) {
    let best = -Infinity;
    for (const m of moves) {
      best = Math.max(best, search(play(board, m, toMove).board, other(toMove), me, depth - 1, alpha, beta));
      alpha = Math.max(alpha, best);
      if (alpha >= beta) break;
    }
    return best;
  }
  let best = Infinity;
  for (const m of moves) {
    best = Math.min(best, search(play(board, m, toMove).board, other(toMove), me, depth - 1, alpha, beta));
    beta = Math.min(beta, best);
    if (alpha >= beta) break;
  }
  return best;
}

export const AI_DEPTH = 2;
export const AI_EXACT = 6;

/** Best move for `side`: a look-ahead of `depth` plies, then exact play once few squares are left. */
export function bestMove(board: Board, side: Side, seed: string, depth: number, exact: number): number | null {
  const moves = legalMoves(board, side);
  if (!moves.length) return null;
  const { empty } = count(board);
  const d = empty <= exact ? exact : depth;
  const scored = moves.map((m) => ({ m, v: search(play(board, m, side).board, other(side), side, d - 1, -Infinity, Infinity) }));
  const top = Math.max(...scored.map((s) => s.v));
  const near = scored.filter((s) => s.v >= top - 3).map((s) => s.m);
  const rng = createRng(`turncoat-ai:${seed}:${empty}:${board.join("")}`);
  return rng.pick(near);
}

/**
 * The computer: two plies of look-ahead with positional sense, then exact play
 * for the last six squares. A fair opponent, not a perfect one: it can be lured
 * into giving up corners. Near-ties are broken by the day's seed, so a given
 * line of play goes the same way for everyone.
 */
export function aiMove(board: Board, seed: string): number | null {
  return bestMove(board, AI, seed, AI_DEPTH, AI_EXACT);
}

export interface Outcome {
  you: number;
  ai: number;
  result: "win" | "draw" | "loss";
  points: number;
  quality: number;
}

/** Win: 600 + 40 per disc of margin. Draw: 400. Loss: 15 per disc you hold. */
export function scoreGame(board: Board): Outcome {
  const { you, ai } = count(board);
  const result = you > ai ? "win" : you === ai ? "draw" : "loss";
  const points = result === "win" ? 600 + 40 * (you - ai) : result === "draw" ? 400 : 15 * you;
  return { you, ai, result, points, quality: you + ai ? you / (you + ai) : 0 };
}
