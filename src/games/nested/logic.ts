import { createRng } from "@/platform/rng";
import { type DuelOutcome, duelOutcome, tieBreak } from "@/games/kit/duel";

/*
 * Nested: noughts and crosses on nine boards at once. The square you pick
 * decides which board the computer must play in next. Win three small boards
 * in a row to win. If nobody does, most small boards wins.
 * Each day you must open in a different board (the same for everyone).
 */

export const YOU = 1;
export const AI = 2;
export type Side = 1 | 2;
export type Mark = 0 | 1 | 2;
/** 81 cells, board b holds cells b*9 .. b*9+8. Boards and cells are numbered row by row. */
export interface State {
  cells: Mark[];
  /** Small-board results: 0 open, 1 you, 2 ai, 3 full with no winner. */
  boards: (0 | 1 | 2 | 3)[];
  /** Board the next move must go in, or -1 for any open board. */
  forced: number;
  turn: Side;
  last: number;
}

export const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
] as const;

export const other = (p: Side): Side => (p === YOU ? AI : YOU);

export function createSetup(seed: string): { state: State; seed: string; opening: number } {
  const rng = createRng(`nested:${seed}`);
  const opening = rng.int(0, 8);
  return { state: { cells: Array(81).fill(0), boards: Array(9).fill(0), forced: opening, turn: YOU, last: -1 }, seed, opening };
}

function lineWinner(get: (i: number) => number): 0 | 1 | 2 {
  for (const [a, b, c] of LINES) {
    const v = get(a);
    if ((v === 1 || v === 2) && get(b) === v && get(c) === v) return v;
  }
  return 0;
}

export function bigWinner(st: State): { side: 0 | 1 | 2; line: number[] } {
  for (const l of LINES) {
    const v = st.boards[l[0]];
    if ((v === 1 || v === 2) && st.boards[l[1]] === v && st.boards[l[2]] === v) return { side: v, line: [...l] };
  }
  return { side: 0, line: [] };
}

export function legal(st: State): number[] {
  if (bigWinner(st).side) return [];
  const out: number[] = [];
  const boards = st.forced >= 0 && st.boards[st.forced] === 0 ? [st.forced] : [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((b) => st.boards[b] === 0);
  for (const b of boards) for (let c = 0; c < 9; c++) if (st.cells[b * 9 + c] === 0) out.push(b * 9 + c);
  return out;
}

export function play(st: State, i: number): State {
  const cells = st.cells.slice();
  cells[i] = st.turn;
  const b = Math.floor(i / 9);
  const boards = st.boards.slice();
  const w = lineWinner((k) => cells[b * 9 + k]!);
  if (w) boards[b] = w;
  else if (cells.slice(b * 9, b * 9 + 9).every((v) => v)) boards[b] = 3;
  const target = i % 9;
  return { cells, boards, forced: boards[target] === 0 ? target : -1, turn: other(st.turn), last: i };
}

export function isOver(st: State) {
  return legal(st).length === 0;
}

export function counts(st: State) {
  return { you: st.boards.filter((v) => v === YOU).length, ai: st.boards.filter((v) => v === AI).length };
}

export function winner(st: State): 0 | 1 | 2 {
  const b = bigWinner(st).side;
  if (b) return b;
  if (!isOver(st)) return 0;
  const c = counts(st);
  return c.you > c.ai ? YOU : c.ai > c.you ? AI : 0;
}

const WEIGHT = [3, 2, 3, 2, 4, 2, 3, 2, 3];

function lineScore(get: (k: number) => number, p: Side): number {
  const o = other(p);
  let s = 0;
  for (const l of LINES) {
    let m = 0;
    let t = 0;
    let dead = false;
    for (const k of l) {
      const v = get(k);
      if (v === p) m++;
      else if (v === o) t++;
      else if (v === 3) dead = true;
    }
    if (dead) continue;
    if (m === 2 && t === 0) s += 1;
    if (t === 2 && m === 0) s -= 1;
  }
  return s;
}

/** Position value for side p. */
function evaluate(st: State, p: Side): number {
  const big = bigWinner(st).side;
  if (big) return big === p ? 100000 : -100000;
  let s = 0;
  for (let b = 0; b < 9; b++) {
    const v = st.boards[b];
    if (v === p) s += 30 * WEIGHT[b]!;
    else if (v === other(p)) s -= 30 * WEIGHT[b]!;
    else if (v === 0) {
      s += 6 * lineScore((k) => st.cells[b * 9 + k]!, p);
      for (let k = 0; k < 9; k++) {
        const c = st.cells[b * 9 + k];
        if (c === p) s += k === 4 ? 2 : 1;
        else if (c === other(p)) s -= k === 4 ? 2 : 1;
      }
    }
  }
  s += 60 * lineScore((k) => st.boards[k]!, p);
  // Handing the opponent a free choice of board is costly.
  if (st.forced < 0) s += st.turn === p ? 25 : -25;
  return s;
}

function negamax(st: State, depth: number, alpha: number, beta: number, budget: { n: number }): number {
  budget.n--;
  const moves = legal(st);
  if (!moves.length || depth === 0 || budget.n <= 0) {
    if (!moves.length && !bigWinner(st).side) {
      const c = counts(st);
      const d = st.turn === YOU ? c.you - c.ai : c.ai - c.you;
      return d > 0 ? 50000 : d < 0 ? -50000 : 0;
    }
    return evaluate(st, st.turn);
  }
  let best = -Infinity;
  for (const m of moves) {
    const v = -negamax(play(st, m), depth - 1, -beta, -alpha, budget);
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best;
}

export function aiMove(st: State, seed: string, strength = 1): number {
  const moves = legal(st);
  const depth = moves.length > 20 ? 3 : moves.length > 9 ? 4 : 5;
  const d = Math.max(1, depth + strength - 1);
  let best = -Infinity;
  let pick = moves[0]!;
  const ply = st.cells.filter(Boolean).length;
  for (const m of moves) {
    const v = -negamax(play(st, m), d - 1, -Infinity, Infinity, { n: 40000 / moves.length }) + tieBreak(seed, ply, m) * 3;
    if (v > best) (best = v), (pick = m);
  }
  return pick;
}

export function scoreGame(st: State): DuelOutcome & { you: number; ai: number } {
  const c = counts(st);
  const w = winner(st);
  const result = w === YOU ? "win" : w === AI ? "loss" : "draw";
  const left = 81 - st.cells.filter(Boolean).length;
  return { ...duelOutcome(result, 40 * Math.max(0, c.you - c.ai) + left * 3, c.you * 45), ...c };
}
