import { createRng } from "@/platform/rng";
import type { DifficultyId } from "@/platform/types";
import { type DuelOutcome, duelOutcome, tieBreak } from "@/games/kit/duel";

/*
 * Leapfrog: the old Hawaiian game of konane on a 6x6 board. The board starts
 * full, light and dark stones in a checkerboard, with two gaps in the middle.
 * A move is a jump: hop one of your stones straight over a computer stone into
 * the empty square behind it, taking the stone. You may keep hopping in the
 * same direction. Every move must capture, so the board thins out until
 * someone can't move: the last player to move wins.
 */

export const N = 6;
export const EMPTY = 0;
export const YOU = 1;
export const AI = 2;
export type Side = typeof YOU | typeof AI;
export type Board = number[];
export const other = (s: Side): Side => (s === YOU ? AI : YOU);

export interface Move {
  from: number;
  to: number;
  /** Stones taken, in hop order. */
  taken: number[];
}

const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]] as const;

export function movesFor(board: Board, side: Side): Move[] {
  const opp = other(side);
  const out: Move[] = [];
  for (let i = 0; i < N * N; i++) {
    if (board[i] !== side) continue;
    const r0 = Math.floor(i / N);
    const c0 = i % N;
    for (const [dr, dc] of DIRS) {
      let r = r0;
      let c = c0;
      const taken: number[] = [];
      for (;;) {
        const mr = r + dr;
        const mc = c + dc;
        const lr = r + 2 * dr;
        const lc = c + 2 * dc;
        if (lr < 0 || lc < 0 || lr >= N || lc >= N) break;
        if (board[mr * N + mc] !== opp || board[lr * N + lc] !== EMPTY) break;
        taken.push(mr * N + mc);
        r = lr;
        c = lc;
        out.push({ from: i, to: r * N + c, taken: taken.slice() });
      }
    }
  }
  return out;
}

export function apply(board: Board, m: Move): Board {
  const b = board.slice();
  b[m.to] = b[m.from]!;
  b[m.from] = EMPTY;
  for (const t of m.taken) b[t] = EMPTY;
  return b;
}

export interface Setup {
  board: Board;
  aiSeed: string;
}

export function createSetup(seed: string): Setup {
  const rng = createRng(`leapfrog:${seed}`);
  const board: Board = Array.from({ length: N * N }, (_, i) => ((Math.floor(i / N) + (i % N)) % 2 === 0 ? YOU : AI));
  // Opening gaps: one of your stones from the middle four, and a computer stone next to it.
  const mid = [2 * N + 2, 3 * N + 3];
  const a = rng.pick(mid);
  const r = Math.floor(a / N);
  const c = a % N;
  const nb = [(r - 1) * N + c, (r + 1) * N + c, r * N + c - 1, r * N + c + 1];
  board[a] = EMPTY;
  board[rng.pick(nb)] = EMPTY;
  return { board, aiSeed: `leapfrog-ai:${seed}` };
}

const WIN = 10000;

/** Mobility: moves you have minus moves they have, plus stones that can move at all. */
function evaluate(board: Board, side: Side): number {
  const mine = movesFor(board, side);
  const theirs = movesFor(board, other(side));
  const movers = (ms: Move[]) => new Set(ms.map((m) => m.from)).size;
  return (mine.length - theirs.length) * 10 + (movers(mine) - movers(theirs)) * 6;
}

interface Ctx {
  nodes: number;
}

function search(board: Board, side: Side, depth: number, alpha: number, beta: number, ply: number, ctx: Ctx): number {
  const moves = movesFor(board, side);
  if (!moves.length) return -WIN + ply;
  if (depth <= 0 || ctx.nodes <= 0) return evaluate(board, side);
  ctx.nodes--;
  let best = -Infinity;
  for (const m of moves) {
    const v = -search(apply(board, m), other(side), depth - 1, -beta, -alpha, ply + 1, ctx);
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best;
}

export const LEVELS: Record<DifficultyId, { depth: number; noise: number; nodes: number }> = {
  easy: { depth: 1, noise: 30, nodes: 2000 },
  normal: { depth: 3, noise: 9, nodes: 6000 },
  hard: { depth: 6, noise: 1, nodes: 60000 },
};

/** The computer's jump, or null when it has none. Deterministic: a node budget, never a clock. */
export function aiMove(board: Board, seed: string, difficulty: DifficultyId = "normal", side: Side = AI): Move | null {
  const lvl = LEVELS[difficulty];
  const moves = movesFor(board, side);
  if (!moves.length) return null;
  const stones = board.filter((v) => v !== EMPTY).length;
  // Late in the game the tree is small: read deeper so the finish is sharp.
  const depth = lvl.depth + (stones <= 14 ? 2 : 0);
  let pick = moves[0]!;
  let best = -Infinity;
  for (const m of moves) {
    const ctx: Ctx = { nodes: Math.floor(lvl.nodes / moves.length) + 50 };
    const raw = -search(apply(board, m), other(side), depth - 1, -Infinity, Infinity, 1, ctx);
    // Noise only matters between moves that aren't a forced win or loss.
    const v = raw + (Math.abs(raw) < WIN / 2 ? tieBreak(seed, stones, m.from, m.to) * lvl.noise : 0);
    if (v > best) (best = v), (pick = m);
  }
  return pick;
}

export const count = (board: Board, side: Side) => board.filter((v) => v === side).length;

export function scoreGame(winner: Side, board: Board, captured: number): DuelOutcome {
  if (winner === YOU) return duelOutcome("win", count(board, YOU) * 15 + Math.max(0, movesFor(board, YOU).length) * 10, 0);
  return duelOutcome("loss", 0, captured * 30);
}
