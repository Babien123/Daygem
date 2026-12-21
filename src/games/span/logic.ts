import { createRng } from "@/platform/rng";
import type { DifficultyId } from "@/platform/types";
import { type DuelOutcome, duelOutcome, tieBreak } from "@/games/kit/duel";

/*
 * Span: a 7x7 board of hexagons (the classic game of Hex). You link your two
 * edges (rows 0 and 6), the computer links its two (columns 0 and 6). Stones
 * never move or get taken, and somebody always gets through: there are no draws.
 * Each day up to four gold cells sit on the board. Gold counts as a stone for
 * BOTH sides (so there are still no draws), and the gold sits symmetrically,
 * so it is equally useful to each side.
 */

export const N = 7;
export const EMPTY = 0;
export const YOU = 1;
export const AI = 2;
export const GOLD = 3;
export type Side = typeof YOU | typeof AI;
export type Board = number[];

export const rc = (i: number) => [Math.floor(i / N), i % N] as const;
const at = (r: number, c: number) => (r >= 0 && c >= 0 && r < N && c < N ? r * N + c : -1);
const NB = [[0, 1], [0, -1], [-1, 0], [1, 0], [-1, 1], [1, -1]] as const;
/** Bridge targets with their two shared neighbours. */
const BRIDGES = [
  [-1, 2, -1, 1, 0, 1],
  [1, -2, 0, -1, 1, -1],
  [-2, 1, -1, 0, -1, 1],
  [2, -1, 1, -1, 1, 0],
  [-1, -1, -1, 0, 0, -1],
  [1, 1, 0, 1, 1, 0],
] as const;

export const NEIGHBOURS: number[][] = Array.from({ length: N * N }, (_, i) => {
  const [r, c] = rc(i);
  return NB.map(([dr, dc]) => at(r + dr, c + dc)).filter((j) => j >= 0);
});
const BRIDGE_LIST: [number, number, number][][] = Array.from({ length: N * N }, (_, i) => {
  const [r, c] = rc(i);
  const out: [number, number, number][] = [];
  for (const [dr, dc, ar, ac, br, bc] of BRIDGES) {
    const t = at(r + dr, c + dc);
    const a = at(r + ar, c + ac);
    const b = at(r + br, c + bc);
    if (t >= 0 && a >= 0 && b >= 0) out.push([t, a, b]);
  }
  return out;
});

export interface Setup {
  board: Board;
  gold: number[];
  aiSeed: string;
}

/** Point-symmetric and mirror-symmetric (rows swap with columns) so neither side gets the better gold. */
export function createSetup(seed: string): Setup {
  const rng = createRng(`span:${seed}`);
  const board: Board = Array(N * N).fill(EMPTY);
  const inner = Array.from({ length: N * N }, (_, i) => i).filter((i) => {
    const [r, c] = rc(i);
    return r > 0 && c > 0 && r < N - 1 && c < N - 1 && !(r === 3 && c === 3) && r !== c && r + c !== N - 1;
  });
  const p = rng.pick(inner);
  const [r, c] = rc(p);
  const gold = [...new Set([at(r, c), at(N - 1 - r, N - 1 - c), at(c, r), at(N - 1 - c, N - 1 - r)])];
  for (const k of gold) board[k] = GOLD;
  return { board, gold, aiSeed: `span-ai:${seed}` };
}

export function legal(board: Board): number[] {
  const out: number[] = [];
  for (let i = 0; i < board.length; i++) if (board[i] === EMPTY) out.push(i);
  return out;
}

const onStart = (i: number, side: Side) => (side === YOU ? rc(i)[0] === 0 : rc(i)[1] === 0);
const onEnd = (i: number, side: Side) => (side === YOU ? rc(i)[0] === N - 1 : rc(i)[1] === N - 1);

/** The chain of stones that links the side's two edges, or null. */
export function winningPath(board: Board, side: Side): number[] | null {
  const prev = new Map<number, number>();
  const queue: number[] = [];
  const mine = (i: number) => board[i] === side || board[i] === GOLD;
  for (let i = 0; i < board.length; i++) if (mine(i) && onStart(i, side)) (prev.set(i, -1), queue.push(i));
  while (queue.length) {
    const i = queue.shift()!;
    if (onEnd(i, side)) {
      const path = [i];
      let k = prev.get(i)!;
      while (k >= 0) (path.push(k), (k = prev.get(k)!));
      return path;
    }
    for (const j of NEIGHBOURS[i]!) if (mine(j) && !prev.has(j)) (prev.set(j, i), queue.push(j));
  }
  return null;
}

export function winner(board: Board): Side | null {
  if (winningPath(board, YOU)) return YOU;
  if (winningPath(board, AI)) return AI;
  return null;
}

/**
 * Fewest empty cells the side still has to fill to link its edges. With `bridges`,
 * two of its stones (or a stone and an edge) that share two empty neighbours count as linked.
 */
export function distance(board: Board, side: Side, bridges = false): number {
  const opp = side === YOU ? AI : YOU;
  const cost = (i: number) => (board[i] === side || board[i] === GOLD ? 0 : board[i] === EMPTY ? 1 : Infinity);
  const own = (i: number) => board[i] === side || board[i] === GOLD;
  const dist = new Array<number>(N * N).fill(Infinity);
  // Small bucket queue: costs are 0 or 1 per step, distances at most N*N.
  const buckets: number[][] = [];
  const push = (i: number, d: number) => {
    if (d >= dist[i]!) return;
    dist[i] = d;
    (buckets[d] ??= []).push(i);
  };
  for (let i = 0; i < N * N; i++) if (onStart(i, side) && board[i] !== opp) push(i, cost(i));
  if (bridges) {
    // Edge template: a stone one row/column in from its edge with both cells in front empty.
    for (let i = 0; i < N * N; i++) {
      if (!own(i)) continue;
      const [r, c] = rc(i);
      const pair = side === YOU ? (r === 1 ? [at(0, c), at(0, c + 1)] : null) : c === 1 ? [at(r, 0), at(r + 1, 0)] : null;
      if (pair && pair.every((j) => j >= 0 && board[j] === EMPTY)) push(i, 0);
    }
  }
  let best = Infinity;
  for (let d = 0; d < buckets.length; d++) {
    const b = buckets[d];
    if (!b) continue;
    for (let k = 0; k < b.length; k++) {
      const i = b[k]!;
      if (dist[i] !== d) continue;
      if (d >= best) return best;
      if (onEnd(i, side)) best = Math.min(best, d);
      if (bridges && own(i)) {
        const [r, c] = rc(i);
        const pair = side === YOU ? (r === N - 2 ? [at(N - 1, c - 1), at(N - 1, c)] : null) : c === N - 2 ? [at(r, N - 1), at(r - 1, N - 1)] : null;
        if (pair && pair.every((j) => j >= 0 && board[j] === EMPTY)) best = Math.min(best, d);
        for (const [t, a, bb] of BRIDGE_LIST[i]!) if (board[a] === EMPTY && board[bb] === EMPTY && cost(t) < Infinity) push(t, d + cost(t));
      }
      for (const j of NEIGHBOURS[i]!) {
        const cj = cost(j);
        if (cj < Infinity) push(j, d + cj);
      }
    }
  }
  return best;
}

export function play(board: Board, i: number, side: Side): Board {
  const b = board.slice();
  b[i] = side;
  return b;
}

/**
 * Two-distance (the classic Hex measure): a cell is only as close to an edge as its
 * SECOND-best neighbour, because the opponent can always block the best one.
 * Returns the best total (start + end) over empty cells and how many cells reach it.
 */
export function potential(board: Board, side: Side): { best: number; count: number } {
  const own = (i: number) => board[i] === side || board[i] === GOLD;
  // Group own stones; each group knows its empty neighbours and which edges it touches.
  const group = new Array<number>(N * N).fill(-1);
  const gEmpty: number[][] = [];
  const gStart: boolean[] = [];
  const gEnd: boolean[] = [];
  for (let i = 0; i < N * N; i++) {
    if (!own(i) || group[i]! >= 0) continue;
    const g = gEmpty.length;
    const libs = new Set<number>();
    let st = false;
    let en = false;
    const stack = [i];
    group[i] = g;
    while (stack.length) {
      const k = stack.pop()!;
      if (onStart(k, side)) st = true;
      if (onEnd(k, side)) en = true;
      for (const j of NEIGHBOURS[k]!) {
        if (own(j) && group[j]! < 0) (group[j] = g), stack.push(j);
        else if (board[j] === EMPTY) libs.add(j);
      }
    }
    gEmpty.push([...libs]);
    gStart.push(st);
    gEnd.push(en);
  }
  const empties: number[] = [];
  const nbrs: number[][] = [];
  const touchStart: boolean[] = [];
  const touchEnd: boolean[] = [];
  for (let i = 0; i < N * N; i++) {
    if (board[i] !== EMPTY) continue;
    const set = new Set<number>();
    let st = onStart(i, side);
    let en = onEnd(i, side);
    for (const j of NEIGHBOURS[i]!) {
      if (board[j] === EMPTY) set.add(j);
      else if (group[j]! >= 0) {
        const g = group[j]!;
        for (const e of gEmpty[g]!) if (e !== i) set.add(e);
        if (gStart[g]) st = true;
        if (gEnd[g]) en = true;
      }
    }
    empties.push(i);
    nbrs[i] = [...set];
    touchStart[i] = st;
    touchEnd[i] = en;
  }
  const run = (touch: boolean[]) => {
    const d = new Array<number>(N * N).fill(99);
    for (const i of empties) if (touch[i]) d[i] = 1;
    for (let changed = true, guard = 0; changed && guard < 40; guard++) {
      changed = false;
      for (const i of empties) {
        if (touch[i]) continue;
        let a = 99;
        let b = 99;
        for (const j of nbrs[i]!) {
          const v = d[j]!;
          if (v < a) (b = a), (a = v);
          else if (v < b) b = v;
        }
        const nv = Math.min(99, b + 1);
        if (nv < d[i]!) (d[i] = nv), (changed = true);
      }
    }
    return d;
  };
  const ds = run(touchStart);
  const de = run(touchEnd);
  let best = 199;
  let count = 0;
  for (const i of empties) {
    const v = ds[i]! + de[i]!;
    if (v < best) (best = v), (count = 1);
    else if (v === best) count++;
  }
  return { best, count };
}

/** Position value for `side`: how much shorter its road is than the opponent's. */
function evaluate(board: Board, side: Side): number {
  // The computer weighs blocking twice as much as its own progress: it moves second, so it must defend.
  const DEF = side === AI ? 2 : 1;
  const opp = side === YOU ? AI : YOU;
  if (winningPath(board, side)) return 1000;
  if (winningPath(board, opp)) return -1000;
  const mine = potential(board, side);
  const theirs = potential(board, opp);
  return (Math.min(40, theirs.best) * DEF - Math.min(40, mine.best)) * 10 + (mine.count - theirs.count) * 0.6;
}

const centre = (i: number) => {
  const [r, c] = rc(i);
  return Math.abs(r - 3) + Math.abs(c - 3) + Math.abs(r + c - 6);
};

export interface AiLevel {
  /** Moves looked at two plies deep. */
  wide: number;
  /** Random wobble added to every move's value. */
  noise: number;
}
export const LEVELS: Record<DifficultyId, AiLevel> = {
  easy: { wide: 0, noise: 12 },
  normal: { wide: 5, noise: 2 },
  hard: { wide: 20, noise: 0.5 },
};

/** Deterministic: same board and seed, same move. */
export function aiMove(board: Board, seed: string, difficulty: DifficultyId = "normal"): number {
  const lvl = LEVELS[difficulty];
  const moves = legal(board);
  const ply = moves.length;
  const first = moves.map((m) => {
    const b = play(board, m, AI);
    return { m, b, v: evaluate(b, AI) - centre(m) * 0.4 + tieBreak(seed, ply, m) * lvl.noise };
  });
  for (const f of first) if (f.v >= 900) return f.m;
  first.sort((a, b) => b.v - a.v);
  if (!lvl.wide) return first[0]!.m;
  let pick = first[0]!.m;
  let best = -Infinity;
  for (const f of first.slice(0, lvl.wide)) {
    // The player's best reply to this move.
    let worst = Infinity;
    for (const r of legal(f.b)) {
      const v = evaluate(play(f.b, r, YOU), AI);
      if (v < worst) worst = v;
      if (worst <= best) break;
    }
    const v = worst - centre(f.m) * 0.4 + tieBreak(seed, ply, f.m, 7) * 0.5;
    if (v > best) (best = v), (pick = f.m);
  }
  return pick;
}

export function stonesOf(board: Board, side: Side): number {
  return board.filter((v) => v === side).length;
}

export function scoreGame(board: Board): DuelOutcome {
  const w = winner(board);
  if (w === YOU) return duelOutcome("win", Math.max(0, 24 - stonesOf(board, YOU)) * 15, 0);
  const left = distance(board, YOU);
  return duelOutcome("loss", 0, Number.isFinite(left) ? (N - Math.min(N, left)) * 40 : 0);
}
