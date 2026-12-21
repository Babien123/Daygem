import { createRng } from "@/platform/rng";
import type { DifficultyId } from "@/platform/types";
import { type DuelOutcome, duelOutcome, tieBreak } from "@/games/kit/duel";

/*
 * Snare: capture go on a 7x7 grid. Stones go on the crossings. A group of
 * touching stones is captured when every crossing next to it is filled by the
 * other side. The first capture wins the game.
 * Every day starts from a crosscut (two stones each, diagonal), placed somewhere
 * near the middle. You can't play where your own stones would have no liberty
 * unless that move captures.
 */

export const N = 7;
export const EMPTY = 0;
export const YOU = 1;
export const AI = 2;
export type Side = typeof YOU | typeof AI;
export type Board = number[];
export const other = (s: Side): Side => (s === YOU ? AI : YOU);
export const rc = (i: number) => [Math.floor(i / N), i % N] as const;

export const NEIGHBOURS: number[][] = Array.from({ length: N * N }, (_, i) => {
  const [r, c] = rc(i);
  const out: number[] = [];
  if (r > 0) out.push(i - N);
  if (r < N - 1) out.push(i + N);
  if (c > 0) out.push(i - 1);
  if (c < N - 1) out.push(i + 1);
  return out;
});

export interface Group {
  side: Side;
  stones: number[];
  libs: number[];
}

/** Every group on the board with its liberties. */
export function groups(board: Board): Group[] {
  const seen = new Uint8Array(N * N);
  const out: Group[] = [];
  for (let i = 0; i < N * N; i++) {
    if (board[i] === EMPTY || seen[i]) continue;
    const side = board[i] as Side;
    const stones: number[] = [];
    const libs = new Set<number>();
    const stack = [i];
    seen[i] = 1;
    while (stack.length) {
      const k = stack.pop()!;
      stones.push(k);
      for (const j of NEIGHBOURS[k]!) {
        if (board[j] === EMPTY) libs.add(j);
        else if (board[j] === side && !seen[j]) (seen[j] = 1), stack.push(j);
      }
    }
    out.push({ side, stones, libs: [...libs] });
  }
  return out;
}

export function groupAt(board: Board, i: number): Group | null {
  return groups(board).find((g) => g.stones.includes(i)) ?? null;
}

export interface Played {
  board: Board;
  captured: number[];
}

/** Places a stone; returns the board after captures (or null if the move is illegal). */
export function play(board: Board, i: number, side: Side): Played | null {
  if (board[i] !== EMPTY) return null;
  const b = board.slice();
  b[i] = side;
  const captured: number[] = [];
  for (const g of groups(b)) if (g.side !== side && g.libs.length === 0) captured.push(...g.stones);
  if (!captured.length) {
    const mine = groupAt(b, i)!;
    if (!mine.libs.length) return null; // no suicide
  }
  for (const k of captured) b[k] = EMPTY;
  return { board: b, captured };
}

export function legalMoves(board: Board, side: Side): number[] {
  const out: number[] = [];
  for (let i = 0; i < N * N; i++) if (board[i] === EMPTY && play(board, i, side)) out.push(i);
  return out;
}

export interface Setup {
  board: Board;
  aiSeed: string;
}

export function createSetup(seed: string): Setup {
  const rng = createRng(`snare:${seed}`);
  const board: Board = Array(N * N).fill(EMPTY);
  const r = rng.int(2, 3);
  const c = rng.int(2, 3);
  const flip = rng.next() < 0.5;
  const a = r * N + c;
  board[a] = flip ? YOU : AI;
  board[a + N + 1] = flip ? YOU : AI;
  board[a + 1] = flip ? AI : YOU;
  board[a + N] = flip ? AI : YOU;
  return { board, aiSeed: `snare-ai:${seed}` };
}

const WIN = 100000;

/** Liberty shape score for `side`: groups short of liberties are in danger. */
function evaluate(board: Board, side: Side): number {
  let v = 0;
  for (const g of groups(board)) {
    const l = g.libs.length;
    const danger = l === 1 ? 60 : l === 2 ? 14 : l === 3 ? 4 : 0;
    const val = l * 1.5 - danger - (l <= 2 ? g.stones.length * 2 : 0);
    v += g.side === side ? val : -val;
  }
  return v;
}

interface Ctx {
  nodes: number;
  seed: string;
  ply0: number;
}

/** Moves for the side to play: captures win at once; a stone in atari must run (or lose). */
function candidates(board: Board, side: Side, gs: Group[]): { win: number | null; forced: number[] | null } {
  const opp = other(side);
  for (const g of gs) if (g.side === opp && g.libs.length === 1) {
    const m = g.libs[0]!;
    if (play(board, m, side)) return { win: m, forced: null };
  }
  const atari = gs.filter((g) => g.side === side && g.libs.length === 1);
  if (atari.length) {
    // Run: extend at the liberty, or capture something touching the group (already ruled out above).
    const runs = [...new Set(atari.map((g) => g.libs[0]!))];
    return { win: null, forced: runs };
  }
  return { win: null, forced: null };
}

function ordered(board: Board, side: Side, gs: Group[]): number[] {
  // Crossings next to stones first, liberties of short groups before those.
  const score = new Map<number, number>();
  for (const g of gs) {
    const w = g.libs.length <= 2 ? 6 : g.libs.length === 3 ? 3 : 1;
    for (const l of g.libs) score.set(l, (score.get(l) ?? 0) + w);
  }
  const moves = [...score.keys()].filter((m) => play(board, m, side));
  moves.sort((a, b) => score.get(b)! - score.get(a)! || a - b);
  return moves;
}

function search(board: Board, side: Side, depth: number, alpha: number, beta: number, ply: number, ctx: Ctx, quiet: number): number {
  ctx.nodes--;
  const gs = groups(board);
  const { win, forced } = candidates(board, side, gs);
  if (win !== null) return WIN - ply;
  let moves: number[];
  if (forced) {
    // Two stones in atari at different points can't both be saved.
    if (forced.length > 1) return -WIN + ply + 1;
    moves = forced.filter((m) => play(board, m, side));
    if (!moves.length) return -WIN + ply + 1;
  } else if (depth <= 0 || ctx.nodes <= 0) {
    // Quiet search: keep reading ataris on two-liberty groups (ladders).
    const stand = evaluate(board, side);
    if (quiet <= 0 || ctx.nodes <= 0) return stand;
    if (stand >= beta) return stand;
    alpha = Math.max(alpha, stand);
    moves = [];
    for (const g of gs) if (g.side !== side && g.libs.length === 2) moves.push(...g.libs);
    moves = [...new Set(moves)].filter((m) => play(board, m, side));
    if (!moves.length) return stand;
    let best = stand;
    for (const m of moves) {
      const v = -search(play(board, m, side)!.board, other(side), 0, -beta, -alpha, ply + 1, ctx, quiet - 1);
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return best;
  } else {
    moves = ordered(board, side, gs).slice(0, 12);
    if (!moves.length) {
      const all = legalMoves(board, side);
      if (!all.length) return -WIN + ply;
      moves = all.slice(0, 12);
    }
  }
  let best = -Infinity;
  for (const m of moves) {
    const v = -search(play(board, m, side)!.board, other(side), forced ? depth : depth - 1, -beta, -alpha, ply + 1, ctx, quiet);
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best;
}

export const LEVELS: Record<DifficultyId, { depth: number; noise: number; nodes: number }> = {
  easy: { depth: 1, noise: 14, nodes: 3000 },
  normal: { depth: 2, noise: 3, nodes: 9000 },
  hard: { depth: 3, noise: 1, nodes: 30000 },
};

/** Deterministic: a node budget, not a clock. Returns -1 if there is no legal move. */
export function aiMove(board: Board, seed: string, difficulty: DifficultyId = "normal"): number {
  const lvl = LEVELS[difficulty];
  const side = AI;
  const gs = groups(board);
  const { win, forced } = candidates(board, side, gs);
  if (win !== null) return win;
  const legal = legalMoves(board, side);
  if (!legal.length) return -1;
  const ply0 = board.filter((v) => v !== EMPTY).length;
  const ctx: Ctx = { nodes: lvl.nodes, seed, ply0 };
  let moves = forced?.length === 1 && legal.includes(forced[0]!) ? [forced[0]!] : ordered(board, side, gs);
  // On a quiet board also consider a few open points so the computer can build shape.
  if (!forced) for (const m of legal) if (!moves.includes(m) && moves.length < 16) moves.push(m);
  if (!moves.length) moves = legal;
  let pick = moves[0]!;
  let best = -Infinity;
  for (const m of moves) {
    const nb = play(board, m, side)!.board;
    const per: Ctx = { nodes: Math.floor(lvl.nodes / moves.length), seed, ply0 };
    const v = -search(nb, other(side), lvl.depth - 1, -Infinity, Infinity, 1, per, 8) + tieBreak(seed, ply0, m) * lvl.noise;
    if (v > best) (best = v), (pick = m);
  }
  void ctx;
  return pick;
}

export interface Tally {
  yourMoves: number;
  captured: number;
}

export function scoreGame(winner: Side | null, t: Tally): DuelOutcome {
  if (winner === YOU) return duelOutcome("win", Math.max(0, 26 - t.yourMoves) * 10 + Math.max(0, t.captured - 1) * 30, 0);
  return duelOutcome("loss", 0, t.yourMoves * 12);
}
