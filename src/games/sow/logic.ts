import { createRng } from "@/platform/rng";
import { type DuelOutcome, duelOutcome, tieBreak } from "@/games/kit/duel";

/*
 * Sow: a sowing game (the mancala family) against the computer.
 * Pits 0-5 are yours (left to right), 6 is your store, 7-12 are the computer's
 * (right to left along the top), 13 is its store. Seeds travel counter-clockwise.
 * Each day the 48 seeds start in a different, mirrored layout.
 */

export const PITS = 6;
export const YOUR_STORE = 6;
export const AI_STORE = 13;
export type Side = "you" | "ai";
export interface State {
  pits: number[];
  turn: Side;
}

export const storeOf = (s: Side) => (s === "you" ? YOUR_STORE : AI_STORE);
export const pitsOf = (s: Side) => (s === "you" ? [0, 1, 2, 3, 4, 5] : [7, 8, 9, 10, 11, 12]);
export const owner = (i: number): Side => (i <= 6 ? "you" : "ai");
export const opposite = (i: number) => 12 - i;

export interface Setup {
  state: State;
  seed: string;
}

export function createSetup(seed: string): Setup {
  const rng = createRng(`sow:${seed}`);
  // 24 seeds per side, 2..6 in each pit, mirrored so both sides start equal.
  let row: number[] = [];
  for (let k = 0; k < 50; k++) {
    row = Array.from({ length: PITS }, () => rng.int(2, 6));
    const sum = row.reduce((a, b) => a + b, 0);
    if (sum === 24) break;
    row = [];
  }
  if (!row.length) row = [4, 4, 4, 4, 4, 4];
  const pits = Array(14).fill(0) as number[];
  row.forEach((n, i) => {
    pits[i] = n;
    pits[7 + i] = n;
  });
  return { state: { pits, turn: "you" }, seed };
}

export function legal(st: State): number[] {
  return pitsOf(st.turn).filter((i) => st.pits[i]! > 0);
}

export interface MoveResult {
  state: State;
  /** Every pit a seed was dropped into, in order. */
  path: number[];
  capture: { from: number; opposite: number; seeds: number } | null;
  extra: boolean;
  /** Seeds swept into stores at the end, per side. */
  sweep: { you: number; ai: number } | null;
}

export function isOver(st: State): boolean {
  return pitsOf("you").every((i) => st.pits[i] === 0) || pitsOf("ai").every((i) => st.pits[i] === 0);
}

export function move(st: State, pit: number): MoveResult {
  const side = st.turn;
  const pits = st.pits.slice();
  let seeds = pits[pit]!;
  if (!seeds || owner(pit) !== side || pit === YOUR_STORE || pit === AI_STORE) throw new Error("illegal");
  pits[pit] = 0;
  const skip = side === "you" ? AI_STORE : YOUR_STORE;
  const path: number[] = [];
  let i = pit;
  while (seeds > 0) {
    i = (i + 1) % 14;
    if (i === skip) continue;
    pits[i]!++;
    path.push(i);
    seeds--;
  }
  let capture: MoveResult["capture"] = null;
  const mine = pitsOf(side);
  if (mine.includes(i) && pits[i] === 1 && pits[opposite(i)]! > 0) {
    const got = pits[opposite(i)]! + 1;
    capture = { from: i, opposite: opposite(i), seeds: got };
    pits[storeOf(side)]! += got;
    pits[i] = 0;
    pits[opposite(i)] = 0;
  }
  const extra = i === storeOf(side);
  let next: State = { pits, turn: extra ? side : side === "you" ? "ai" : "you" };
  let sweep: MoveResult["sweep"] = null;
  if (isOver(next)) {
    const you = pitsOf("you").reduce((a, k) => a + pits[k]!, 0);
    const ai = pitsOf("ai").reduce((a, k) => a + pits[k]!, 0);
    for (const k of [...pitsOf("you"), ...pitsOf("ai")]) pits[k] = 0;
    pits[YOUR_STORE]! += you;
    pits[AI_STORE]! += ai;
    sweep = { you, ai };
    next = { pits, turn: next.turn };
  }
  return { state: next, path, capture, extra, sweep };
}

function evaluate(st: State): number {
  // From the computer's point of view.
  const p = st.pits;
  const store = p[AI_STORE]! - p[YOUR_STORE]!;
  const onSide = pitsOf("ai").reduce((a, k) => a + p[k]!, 0) - pitsOf("you").reduce((a, k) => a + p[k]!, 0);
  return store * 4 + onSide;
}

function search(st: State, depth: number, alpha: number, beta: number): number {
  if (isOver(st)) return (st.pits[AI_STORE]! - st.pits[YOUR_STORE]!) * 1000;
  if (depth <= 0) return evaluate(st);
  const moves = legal(st);
  if (st.turn === "ai") {
    let best = -Infinity;
    for (const m of moves) {
      const r = move(st, m);
      const v = search(r.state, r.extra ? depth : depth - 1, alpha, beta);
      if (v > best) best = v;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best;
  }
  let best = Infinity;
  for (const m of moves) {
    const r = move(st, m);
    const v = search(r.state, r.extra ? depth : depth - 1, alpha, beta);
    if (v < best) best = v;
    if (best < beta) beta = best;
    if (alpha >= beta) break;
  }
  return best;
}

export const AI_DEPTH = 6;

export function aiMove(st: State, seed: string, depth = AI_DEPTH): number {
  const moves = legal(st);
  let best = -Infinity;
  let pick = moves[0]!;
  const ply = st.pits.reduce((a, b, i) => a + b * (i + 1), 0);
  for (const m of moves) {
    const r = move(st, m);
    const v = search(r.state, r.extra ? depth : depth - 1, -Infinity, Infinity) + tieBreak(seed, ply, m);
    if (v > best) (best = v), (pick = m);
  }
  return pick;
}

export function scoreGame(st: State): DuelOutcome & { you: number; ai: number } {
  const you = st.pits[YOUR_STORE]!;
  const ai = st.pits[AI_STORE]!;
  const result = you > ai ? "win" : you === ai ? "draw" : "loss";
  return { ...duelOutcome(result, (you - ai) * 15, you * 8), you, ai };
}
