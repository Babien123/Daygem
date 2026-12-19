import { createRng } from "@/platform/rng";
import { type DuelOutcome, duelOutcome, tieBreak } from "@/games/kit/duel";

/*
 * Crumble: two pieces on a 7x7 floor. Each turn you slide like a chess queen
 * (any distance in a straight line or diagonal, not over holes or the other
 * piece) and the tile you left crumbles away. Whoever can't move loses.
 * Each day the starting squares and six holes change (point-symmetric, so fair).
 */

export const N = 7;
export type Side = "you" | "ai";
export interface State {
  /** true = tile still there */
  floor: boolean[];
  you: number;
  ai: number;
  turn: Side;
}
export const xy = (i: number) => [i % N, Math.floor(i / N)] as const;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

export function createSetup(seed: string): { state: State; seed: string } {
  const rng = createRng(`crumble:${seed}`);
  const floor = Array(N * N).fill(true) as boolean[];
  const mid = (N * N - 1) / 2;
  const pool = Array.from({ length: N * N }, (_, i) => i).filter((i) => i < mid);
  const you = 6 * N + rng.int(1, 5) - (rng.next() < 0.5 ? N : 0); // bottom area
  const ai = N * N - 1 - you;
  const holes: number[] = [];
  const shuffled = rng.shuffle(pool);
  for (const h of shuffled) {
    if (holes.length >= 6) break;
    const m = N * N - 1 - h;
    if ([you, ai].includes(h) || [you, ai].includes(m)) continue;
    // Keep holes off the squares right next to the pieces so the opening isn't forced.
    const near = (a: number, b: number) => Math.max(Math.abs(xy(a)[0] - xy(b)[0]), Math.abs(xy(a)[1] - xy(b)[1])) <= 1;
    if (near(h, you) || near(h, ai) || near(m, you) || near(m, ai)) continue;
    holes.push(h, m);
  }
  for (const h of holes) floor[h] = false;
  return { state: { floor, you, ai, turn: "you" }, seed };
}

export function movesFrom(st: State, side: Side): number[] {
  const from = side === "you" ? st.you : st.ai;
  const block = side === "you" ? st.ai : st.you;
  const out: number[] = [];
  const [x0, y0] = xy(from);
  for (const [dx, dy] of DIRS) {
    let x = x0 + dx;
    let y = y0 + dy;
    while (x >= 0 && y >= 0 && x < N && y < N) {
      const i = y * N + x;
      if (!st.floor[i] || i === block) break;
      out.push(i);
      x += dx;
      y += dy;
    }
  }
  return out;
}

export function move(st: State, to: number): State {
  const floor = st.floor.slice();
  if (st.turn === "you") {
    floor[st.you] = false;
    return { floor, you: to, ai: st.ai, turn: "ai" };
  }
  floor[st.ai] = false;
  return { floor, you: st.you, ai: to, turn: "you" };
}

/** The side to move has no move: it loses. */
export function loser(st: State): Side | null {
  return movesFrom(st, st.turn).length ? null : st.turn;
}

/** Tiles a piece can still reach by any path of king steps (a rough room-size measure). */
export function region(st: State, side: Side): number {
  const from = side === "you" ? st.you : st.ai;
  const seen = new Set([from]);
  const stack = [from];
  while (stack.length) {
    const i = stack.pop()!;
    const [x, y] = xy(i);
    for (const [dx, dy] of DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      const j = ny * N + nx;
      if (!st.floor[j] || seen.has(j) || j === st.you || j === st.ai) continue;
      seen.add(j);
      stack.push(j);
    }
  }
  return seen.size - 1;
}

function evaluate(st: State, side: Side): number {
  const opp = side === "you" ? "ai" : "you";
  const a = movesFrom(st, side).length;
  const b = movesFrom(st, opp).length;
  const ra = region(st, side);
  const rb = region(st, opp);
  return a * 3 - b * 4 + (ra - rb) * 2;
}

function negamax(st: State, depth: number, alpha: number, beta: number, ply: number, budget: { n: number }): number {
  budget.n--;
  const side = st.turn;
  const ms = movesFrom(st, side);
  if (!ms.length) return -10000 + ply;
  if (depth <= 0 || budget.n <= 0) return evaluate(st, side);
  let best = -Infinity;
  for (const m of ms) {
    const v = -negamax(move(st, m), depth - 1, -beta, -alpha, ply + 1, budget);
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best;
}

/** Deterministic: a fixed node budget, not a clock, so every player faces the same computer. */
export function aiMove(st: State, seed: string, depth = 4, nodes = 90000): number {
  const ms = movesFrom(st, st.turn);
  const ply = st.floor.filter((f) => !f).length;
  // Order by a quick look so the search cuts early.
  const scored = ms.map((m) => ({ m, q: -evaluate(move(st, m), st.turn === "you" ? "ai" : "you") }));
  scored.sort((a, b) => b.q - a.q);
  let best = -Infinity;
  let pick = scored[0]?.m ?? ms[0]!;
  for (const { m } of scored) {
    const v = -negamax(move(st, m), depth - 1, -Infinity, Infinity, 1, { n: nodes / ms.length }) + tieBreak(seed, ply, m) * 1.5;
    if (v > best) (best = v), (pick = m);
  }
  return pick;
}

export function scoreGame(st: State, movesMade: number): DuelOutcome {
  const l = loser(st);
  if (l === "ai") return duelOutcome("win", 20 * region(st, "you") + 60, 0);
  return duelOutcome("loss", 0, movesMade * 14);
}
