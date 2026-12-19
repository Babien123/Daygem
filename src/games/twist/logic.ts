import { createRng } from "@/platform/rng";
import { type DuelOutcome, duelOutcome, tieBreak } from "@/games/kit/duel";

/*
 * Twist: a 6x6 board made of four 3x3 corners. Each turn, place a marble,
 * then turn any one corner a quarter turn. Five in a row wins.
 * Each day two stones (the same for everyone) sit on the board. They turn with
 * their corner and block lines.
 */

export const N = 6;
export const EMPTY = 0;
export const YOU = 1;
export const AI = 2;
export const STONE = 3;
export type Cell = 0 | 1 | 2 | 3;
export type Side = 1 | 2;
export type Board = Cell[];
/** Quadrants: 0 top-left, 1 top-right, 2 bottom-left, 3 bottom-right. dir 1 = clockwise. */
export interface Twist {
  q: number;
  dir: 1 | -1;
}
export interface Move {
  at: number;
  twist: Twist;
}
export const other = (p: Side): Side => (p === YOU ? AI : YOU);
export const xy = (i: number) => [i % N, Math.floor(i / N)] as const;
export const quadOf = (i: number) => (xy(i)[1] >= 3 ? 2 : 0) + (xy(i)[0] >= 3 ? 1 : 0);

export function createSetup(seed: string): { board: Board; seed: string } {
  const rng = createRng(`twist:${seed}`);
  const board: Board = Array(N * N).fill(EMPTY);
  // One stone in two opposite corners, mirrored through the centre. Never the corner's middle (it wouldn't move).
  const spots = [0, 1, 2, 3, 5, 6, 7, 8];
  const k = rng.pick(spots);
  const qx = rng.next() < 0.5 ? 0 : 3;
  const a = (Math.floor(k / 3)) * N + qx + (k % 3);
  board[a] = STONE;
  board[N * N - 1 - a] = STONE;
  return { board, seed };
}

export function rotate(board: Board, t: Twist): Board {
  const b = board.slice();
  const ox = t.q % 2 ? 3 : 0;
  const oy = t.q >= 2 ? 3 : 0;
  for (let y = 0; y < 3; y++)
    for (let x = 0; x < 3; x++) {
      // clockwise: (x, y) -> (2 - y, x)
      const [nx, ny] = t.dir === 1 ? [2 - y, x] : [y, 2 - x];
      b[(oy + ny) * N + ox + nx] = board[(oy + y) * N + ox + x]!;
    }
  return b;
}

export const TWISTS: Twist[] = [0, 1, 2, 3].flatMap((q) => [{ q, dir: 1 as const }, { q, dir: -1 as const }]);

export function play(board: Board, m: Move, p: Side): Board {
  const b = board.slice();
  b[m.at] = p;
  return rotate(b, m.twist);
}

export const WINDOWS: number[][] = (() => {
  const out: number[][] = [];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++)
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]] as const) {
        const cells: number[] = [];
        for (let k = 0; k < 5; k++) {
          const cx = x + dx * k;
          const cy = y + dy * k;
          if (cx < 0 || cy < 0 || cx >= N || cy >= N) break;
          cells.push(cy * N + cx);
        }
        if (cells.length === 5) out.push(cells);
      }
  return out;
})();

export function fives(board: Board, p: Side): number[][] {
  return WINDOWS.filter((w) => w.every((i) => board[i] === p));
}

/** 0 = not over, or the result once someone has five or the board is full. */
export function result(board: Board): { over: boolean; winner: Side | 0; line: number[] } {
  const y = fives(board, YOU);
  const a = fives(board, AI);
  if (y.length && a.length) return { over: true, winner: 0, line: [...y[0]!, ...a[0]!] };
  if (y.length) return { over: true, winner: YOU, line: y[0]! };
  if (a.length) return { over: true, winner: AI, line: a[0]! };
  if (board.every((v) => v !== EMPTY)) return { over: true, winner: 0, line: [] };
  return { over: false, winner: 0, line: [] };
}

const VAL = [0, 1, 6, 40, 400, 100000];
function evaluate(board: Board, p: Side): number {
  const o = other(p);
  let s = 0;
  for (const w of WINDOWS) {
    let m = 0;
    let t = 0;
    let dead = false;
    for (const i of w) {
      const v = board[i];
      if (v === p) m++;
      else if (v === o) t++;
      else if (v === STONE) dead = true;
    }
    if (dead || (m && t)) continue;
    s += VAL[m]! - VAL[t]! * 1.2;
  }
  return s;
}

export function allMoves(board: Board): Move[] {
  const out: Move[] = [];
  for (let i = 0; i < N * N; i++) if (board[i] === EMPTY) for (const twist of TWISTS) out.push({ at: i, twist });
  return out;
}

/** Depth two: the computer's move, then your best reply. */
export function aiMove(board: Board, seed: string, side: Side = AI): Move {
  const ms = allMoves(board);
  const opp = other(side);
  const ply = board.filter((v) => v === YOU || v === AI).length;
  // 1. Win now if possible.
  for (const m of ms) {
    const r = result(play(board, m, side));
    if (r.over && r.winner === side) return m;
  }
  // 2. Order by a one-ply look, then check the best few against every reply.
  const scored = ms
    .map((m) => {
      const b = play(board, m, side);
      const r = result(b);
      const v = r.over ? (r.winner === side ? 1e9 : r.winner === opp ? -1e9 : 0) : evaluate(b, side);
      return { m, b, v: v + tieBreak(seed, ply, m.at, m.twist.q, m.twist.dir) * 3 };
    })
    .sort((a, b) => b.v - a.v);
  let best = -Infinity;
  let pick = scored[0]!.m;
  for (const { m, b } of scored.slice(0, 40)) {
    const r = result(b);
    if (r.over) {
      const v = r.winner === side ? 1e9 : r.winner === opp ? -1e9 : 0;
      if (v > best) (best = v), (pick = m);
      continue;
    }
    let worst = Infinity;
    for (const reply of allMoves(b)) {
      const b2 = play(b, reply, opp);
      const r2 = result(b2);
      const v = r2.over ? (r2.winner === opp ? -1e9 : r2.winner === side ? 1e9 : 0) : evaluate(b2, side);
      if (v < worst) worst = v;
      if (worst <= best) break;
    }
    if (worst > best) (best = worst), (pick = m);
  }
  return pick;
}

export function scoreGame(board: Board): DuelOutcome {
  const r = result(board);
  const empty = board.filter((v) => v === EMPTY).length;
  const mine = board.filter((v) => v === YOU).length;
  if (r.over && r.winner === YOU) return duelOutcome("win", 60 + empty * 14, 0);
  if (r.over && r.winner === 0) return duelOutcome("draw", 0, 0);
  // Best line you built counts for something.
  let bestLine = 0;
  for (const w of WINDOWS) {
    if (w.some((i) => board[i] === AI || board[i] === STONE)) continue;
    bestLine = Math.max(bestLine, w.filter((i) => board[i] === YOU).length);
  }
  return duelOutcome("loss", 0, mine * 10 + bestLine * 30);
}
