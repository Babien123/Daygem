import { createRng } from "@/platform/rng";
import type { DifficultyId } from "@/platform/types";
import { type DuelOutcome, duelOutcome, tieBreak } from "@/games/kit/duel";

/*
 * Spill: a colour-flood duel. You hold the top-left corner, the computer the
 * bottom-right. On your turn pick a colour: your whole patch turns that colour
 * and soaks up every touching unclaimed square of it. You may not pick your own
 * colour or the computer's. Claim more than half the board to win.
 * The board is point-symmetric (colours and rocks), so neither corner is better;
 * the rocks make chokepoints worth fighting for.
 */

export const N = 11;
export const COLOURS = 6;
export const ROCK = -1;
export const NONE = 0;
export const YOU = 1;
export const AI = 2;
export type Side = typeof YOU | typeof AI;
export const other = (s: Side): Side => (s === YOU ? AI : YOU);
export const START: Record<Side, number> = { [YOU]: 0, [AI]: N * N - 1 };

export const NEIGHBOURS: number[][] = Array.from({ length: N * N }, (_, i) => {
  const r = Math.floor(i / N);
  const c = i % N;
  const out: number[] = [];
  if (r > 0) out.push(i - N);
  if (r < N - 1) out.push(i + N);
  if (c > 0) out.push(i - 1);
  if (c < N - 1) out.push(i + 1);
  return out;
});

export interface State {
  /** Colour 0..5 per square, or ROCK. */
  colour: number[];
  /** NONE, YOU or AI per square. */
  owner: number[];
  you: number;
  ai: number;
  /** Squares that are not rock. */
  total: number;
  turn: Side;
  ply: number;
}

export const colourOf = (st: State, side: Side) => st.colour[START[side]]!;

/** Spreads `side`'s patch through touching unclaimed squares of its colour. Returns the new squares in flood order. */
function soak(colour: number[], owner: number[], side: Side): number[] {
  const k = colour[START[side]]!;
  const queue: number[] = [];
  for (let i = 0; i < owner.length; i++) if (owner[i] === side) queue.push(i);
  const added: number[] = [];
  for (let q = 0; q < queue.length; q++) {
    for (const j of NEIGHBOURS[queue[q]!]!) {
      if (owner[j] === NONE && colour[j] === k) {
        owner[j] = side;
        added.push(j);
        queue.push(j);
      }
    }
  }
  return added;
}

export interface Setup {
  state: State;
  aiSeed: string;
}

export function createSetup(seed: string): Setup {
  for (let attempt = 0; ; attempt++) {
    const rng = createRng(`spill:${seed}:${attempt}`);
    const colour = new Array<number>(N * N).fill(0);
    const half = Math.ceil((N * N) / 2);
    for (let i = 0; i < half; i++) {
      const k = rng.int(0, COLOURS - 1);
      colour[i] = k;
      // The mirror square gets a fixed shuffle of the colour, so the pattern isn't an obvious copy.
      colour[N * N - 1 - i] = (k + 3) % COLOURS;
    }
    // Rocks in mirrored pairs, away from the corners.
    const rocks = rng.int(3, 5);
    for (let k = 0; k < rocks; k++) {
      const r = rng.int(2, N - 3);
      const c = rng.int(1, N - 2);
      const i = r * N + c;
      if (i === (N * N - 1) / 2) continue;
      colour[i] = ROCK;
      colour[N * N - 1 - i] = ROCK;
      // Sometimes a rock is a short wall.
      if (rng.next() < 0.5 && c + 1 < N - 1) (colour[i + 1] = ROCK), (colour[N * N - 2 - i] = ROCK);
    }
    if (colour[0] === colour[N * N - 1]) continue;
    // Every open square must be reachable.
    const open = colour.filter((v) => v !== ROCK).length;
    const seen = new Uint8Array(N * N);
    const stack = [0];
    seen[0] = 1;
    let n = 0;
    while (stack.length) {
      const i = stack.pop()!;
      n++;
      for (const j of NEIGHBOURS[i]!) if (!seen[j] && colour[j] !== ROCK) (seen[j] = 1), stack.push(j);
    }
    if (n !== open && attempt < 40) continue;
    const owner = new Array<number>(N * N).fill(NONE);
    owner[START[YOU]] = YOU;
    owner[START[AI]] = AI;
    soak(colour, owner, YOU);
    soak(colour, owner, AI);
    const you = owner.filter((o) => o === YOU).length;
    const ai = owner.filter((o) => o === AI).length;
    if (you !== ai && attempt < 40) continue;
    return { state: { colour, owner, you, ai, total: open, turn: YOU, ply: 0 }, aiSeed: `spill-ai:${seed}` };
  }
}

/** Colours the side may pick: not its own, not the opponent's. */
export function legalColours(st: State, side: Side = st.turn): number[] {
  const a = colourOf(st, side);
  const b = colourOf(st, other(side));
  const out: number[] = [];
  for (let k = 0; k < COLOURS; k++) if (k !== a && k !== b) out.push(k);
  return out;
}

export interface Moved {
  state: State;
  added: number[];
}

export function pick(st: State, k: number): Moved {
  const side = st.turn;
  const colour = st.colour.slice();
  const owner = st.owner.slice();
  for (let i = 0; i < owner.length; i++) if (owner[i] === side) colour[i] = k;
  const added = soak(colour, owner, side);
  const you = st.you + (side === YOU ? added.length : 0);
  const ai = st.ai + (side === AI ? added.length : 0);
  return { state: { colour, owner, you, ai, total: st.total, turn: other(side), ply: st.ply + 1 }, added };
}

/** How many squares picking `k` would claim for the side to move. */
export function gain(st: State, k: number): number {
  const side = st.turn;
  const k0 = colourOf(st, side);
  if (k === k0) return 0;
  const seen = new Uint8Array(N * N);
  const queue: number[] = [];
  for (let i = 0; i < st.owner.length; i++) if (st.owner[i] === side) queue.push(i);
  let n = 0;
  for (let q = 0; q < queue.length; q++) {
    for (const j of NEIGHBOURS[queue[q]!]!) {
      if (!seen[j] && st.owner[j] === NONE && st.colour[j] === k) {
        seen[j] = 1;
        n++;
        queue.push(j);
      }
    }
  }
  return n;
}

export const MAX_PLY = 160;
export const majority = (st: State) => Math.floor(st.total / 2) + 1;

export function isOver(st: State): boolean {
  const need = majority(st);
  return st.you >= need || st.ai >= need || st.you + st.ai >= st.total || st.ply >= MAX_PLY;
}

export function winner(st: State): Side | null | "draw" {
  if (!isOver(st)) return null;
  return st.you > st.ai ? YOU : st.ai > st.you ? AI : "draw";
}

/** Squares still open to the side: unclaimed squares it can reach without crossing the other patch. */
function reach(st: State, side: Side): number {
  const seen = new Uint8Array(N * N);
  const queue: number[] = [];
  for (let i = 0; i < st.owner.length; i++) if (st.owner[i] === side) (queue.push(i), (seen[i] = 1));
  let n = 0;
  for (let q = 0; q < queue.length; q++) {
    for (const j of NEIGHBOURS[queue[q]!]!) {
      if (!seen[j] && st.owner[j] === NONE && st.colour[j] !== ROCK) {
        seen[j] = 1;
        n++;
        queue.push(j);
      }
    }
  }
  return n;
}

/** Value for `side`: squares held, plus a little for the best next soak and for room to grow. */
function evaluate(st: State, side: Side): number {
  const mine = side === YOU ? st.you : st.ai;
  const theirs = side === YOU ? st.ai : st.you;
  const need = majority(st);
  if (mine >= need) return 1000 + mine - theirs;
  if (theirs >= need) return -1000 - theirs + mine;
  const r = reach(st, side) - reach(st, other(side));
  return mine - theirs + r * 0.15;
}

function search(st: State, depth: number, alpha: number, beta: number): number {
  const side = st.turn;
  if (depth === 0 || isOver(st)) return evaluate(st, side);
  let best = -Infinity;
  const moves = legalColours(st).map((k) => ({ k, g: gain(st, k) })).sort((a, b) => b.g - a.g || a.k - b.k);
  for (const { k } of moves) {
    const v = -search(pick(st, k).state, depth - 1, -beta, -alpha);
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best;
}

export const LEVELS: Record<DifficultyId, { depth: number; noise: number }> = {
  easy: { depth: 1, noise: 4 },
  normal: { depth: 3, noise: 1.6 },
  hard: { depth: 5, noise: 0.3 },
};

/** The colour the side to move picks. Deterministic per seed and position. */
export function aiMove(st: State, seed: string, difficulty: DifficultyId = "normal"): number {
  const lvl = LEVELS[difficulty];
  let pickK = legalColours(st)[0]!;
  let best = -Infinity;
  for (const k of legalColours(st)) {
    const v = -search(pick(st, k).state, lvl.depth - 1, -Infinity, Infinity) + tieBreak(seed, st.ply, k) * lvl.noise;
    if (v > best) (best = v), (pickK = k);
  }
  return pickK;
}

export function scoreGame(st: State): DuelOutcome {
  const w = winner(st);
  if (w === YOU) return duelOutcome("win", Math.min(400, (st.you - st.ai) * 8), 0);
  if (w === "draw") return duelOutcome("draw", 0, 0);
  return duelOutcome("loss", 0, st.you * 5);
}
