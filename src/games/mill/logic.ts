import type { DifficultyId } from "@/platform/types";
import { type DuelOutcome, duelOutcome, tieBreak } from "@/games/kit/duel";

/*
 * Mill: six men's morris. Sixteen points on two nested squares. Each side has
 * six pieces. First place them one at a time, then slide them along the lines
 * to a neighbouring empty point. Three of yours along one side of a square is a
 * mill: you take one of the computer's pieces (not one sitting in a mill, unless
 * they all are). Bring the computer down to two pieces, or leave it without a
 * move, to win. Twenty moves in a row without a capture is a draw.
 */

export const POINTS = 16;
export const PIECES = 6;
export const EMPTY = 0;
export const YOU = 1;
export const AI = 2;
export type Side = typeof YOU | typeof AI;
export const other = (s: Side): Side => (s === YOU ? AI : YOU);
export const QUIET_LIMIT = 20;

/** Points go clockwise from the top-left corner: 0-7 the outer square, 8-15 the inner one. */
export const ADJ: number[][] = Array.from({ length: POINTS }, (_, i) => {
  const b = i < 8 ? 0 : 8;
  const k = i - b;
  const out = [b + ((k + 1) % 8), b + ((k + 7) % 8)];
  if (k % 2 === 1) out.push(i < 8 ? i + 8 : i - 8);
  return out;
});

export const MILLS: number[][] = [0, 8].flatMap((b) => [[b, b + 1, b + 2], [b + 2, b + 3, b + 4], [b + 4, b + 5, b + 6], [b + 6, b + 7, b]]);
const MILLS_AT: number[][][] = Array.from({ length: POINTS }, (_, i) => MILLS.filter((m) => m.includes(i)));

export interface State {
  board: number[];
  /** Pieces still to place. */
  hand: Record<Side, number>;
  turn: Side;
  /** Moves since the last capture (only counted once both hands are empty). */
  quiet: number;
}

export interface Move {
  /** -1 when placing from the hand. */
  from: number;
  to: number;
  /** Piece taken when the move closes a mill, else -1. */
  take: number;
}

export interface Setup {
  state: State;
  aiSeed: string;
}

/** Every day starts from the empty board; the seed only steers the computer's choice between equal moves. */
export function createSetup(seed: string): Setup {
  return { state: { board: Array(POINTS).fill(EMPTY), hand: { [YOU]: PIECES, [AI]: PIECES }, turn: YOU, quiet: 0 }, aiSeed: `mill-ai:${seed}` };
}

export const count = (st: State, side: Side) => st.board.filter((v) => v === side).length + st.hand[side];

export function inMill(board: number[], i: number): boolean {
  const s = board[i];
  return s !== EMPTY && MILLS_AT[i]!.some((m) => m.every((j) => board[j] === s));
}

/** Pieces of `victim` that may be taken. */
export function takeable(board: number[], victim: Side): number[] {
  const all: number[] = [];
  for (let i = 0; i < POINTS; i++) if (board[i] === victim) all.push(i);
  const free = all.filter((i) => !inMill(board, i));
  return free.length ? free : all;
}

/** Does putting `side` on `to` (after leaving `from`) close a mill? */
export function closesMill(board: number[], from: number, to: number, side: Side): boolean {
  return MILLS_AT[to]!.some((m) => m.every((j) => j === to || (j !== from && board[j] === side)));
}

/** Steps without the take: where pieces can go. */
export function steps(st: State, side: Side = st.turn): { from: number; to: number }[] {
  const out: { from: number; to: number }[] = [];
  if (st.hand[side] > 0) {
    for (let i = 0; i < POINTS; i++) if (st.board[i] === EMPTY) out.push({ from: -1, to: i });
    return out;
  }
  for (let i = 0; i < POINTS; i++) if (st.board[i] === side) for (const j of ADJ[i]!) if (st.board[j] === EMPTY) out.push({ from: i, to: j });
  return out;
}

export function legalMoves(st: State): Move[] {
  const side = st.turn;
  const out: Move[] = [];
  for (const s of steps(st, side)) {
    if (closesMill(st.board, s.from, s.to, side)) {
      const b = st.board.slice();
      if (s.from >= 0) b[s.from] = EMPTY;
      b[s.to] = side;
      for (const t of takeable(b, other(side))) out.push({ ...s, take: t });
      if (!b.includes(other(side))) out.push({ ...s, take: -1 });
    } else out.push({ ...s, take: -1 });
  }
  return out;
}

export function apply(st: State, m: Move): State {
  const side = st.turn;
  const board = st.board.slice();
  const hand = { ...st.hand };
  if (m.from >= 0) board[m.from] = EMPTY;
  else hand[side]--;
  board[m.to] = side;
  if (m.take >= 0) board[m.take] = EMPTY;
  const moving = hand[YOU] === 0 && hand[AI] === 0;
  return { board, hand, turn: other(side), quiet: m.take >= 0 ? 0 : moving ? st.quiet + 1 : 0 };
}

export type Outcome = Side | "draw" | null;

/** Who has won, if anyone, with the side to move about to play. */
export function result(st: State): Outcome {
  if (count(st, YOU) < 3) return AI;
  if (count(st, AI) < 3) return YOU;
  if (steps(st).length === 0) return other(st.turn);
  if (st.quiet >= QUIET_LIMIT) return "draw";
  return null;
}

const WIN = 100000;

/** Open twos: two of a side's pieces on a line whose third point is empty. */
function twos(board: number[], side: Side): number {
  let n = 0;
  for (const m of MILLS) {
    let mine = 0;
    let empty = 0;
    for (const j of m) mine += board[j] === side ? 1 : 0, empty += board[j] === EMPTY ? 1 : 0;
    if (mine === 2 && empty === 1) n++;
  }
  return n;
}

function evaluate(st: State, side: Side): number {
  const opp = other(side);
  const material = (count(st, side) - count(st, opp)) * 100;
  const mob = st.hand[YOU] + st.hand[AI] === 0 ? (steps(st, side).length - steps(st, opp).length) * 6 : 0;
  return material + mob + (twos(st.board, side) - twos(st.board, opp)) * 14;
}

interface Ctx {
  nodes: number;
}

function search(st: State, depth: number, alpha: number, beta: number, ply: number, ctx: Ctx): number {
  const r = result(st);
  if (r === "draw") return 0;
  if (r !== null) return r === st.turn ? WIN - ply : -WIN + ply;
  if (depth <= 0 || ctx.nodes <= 0) return evaluate(st, st.turn);
  ctx.nodes--;
  const moves = legalMoves(st);
  // Captures first: they decide most lines.
  moves.sort((a, b) => (b.take >= 0 ? 1 : 0) - (a.take >= 0 ? 1 : 0));
  let best = -Infinity;
  for (const m of moves) {
    const v = -search(apply(st, m), depth - 1, -beta, -alpha, ply + 1, ctx);
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best;
}

export const LEVELS: Record<DifficultyId, { depth: number; noise: number; nodes: number }> = {
  easy: { depth: 1, noise: 40, nodes: 2000 },
  normal: { depth: 3, noise: 12, nodes: 8000 },
  hard: { depth: 5, noise: 2, nodes: 60000 },
};

/** The computer's move (for the side to move). Deterministic: a node budget, never a clock. */
export function aiMove(st: State, seed: string, difficulty: DifficultyId = "normal"): Move | null {
  const lvl = LEVELS[difficulty];
  const moves = legalMoves(st);
  if (!moves.length) return null;
  const ply = POINTS * 2 - st.hand[YOU] - st.hand[AI] + st.quiet;
  let pick = moves[0]!;
  let best = -Infinity;
  for (const m of moves) {
    const ctx: Ctx = { nodes: Math.floor(lvl.nodes / moves.length) + 40 };
    const raw = -search(apply(st, m), lvl.depth - 1, -Infinity, Infinity, 1, ctx);
    const v = raw + (Math.abs(raw) < WIN / 2 ? tieBreak(seed, ply, m.from, m.to, m.take) * lvl.noise : 0);
    if (v > best) (best = v), (pick = m);
  }
  return pick;
}

export function scoreGame(st: State, moves: number): DuelOutcome {
  const r = result(st);
  const mine = count(st, YOU);
  const theirs = count(st, AI);
  if (r === YOU) return duelOutcome("win", mine * 40 + Math.max(0, 30 - moves) * 6, 0);
  if (r === "draw") return duelOutcome("draw", 0, 0);
  return duelOutcome("loss", 0, (PIECES - theirs) * 70 + moves * 2);
}
