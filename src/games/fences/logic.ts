import { createRng } from "@/platform/rng";

/*
 * Fences: draw a fence between two posts; close the fourth side of a plot and
 * you claim it and draw again. 4x4 plots against the computer.
 *
 * Edge ids: horizontal fences first (row r = 0..H, col c = 0..W-1), then
 * vertical ones (row r = 0..H-1, col c = 0..W).
 */

export const W = 4;
export const H = 4;
export const H_EDGES = (H + 1) * W;
export const EDGES = H_EDGES + H * (W + 1);
export const BOXES = W * H;
export type Owner = 0 | 1 | 2; // 0 open, 1 you, 2 computer
export const YOU = 1;
export const AI = 2;

export const hEdge = (r: number, c: number) => r * W + c;
export const vEdge = (r: number, c: number) => H_EDGES + r * (W + 1) + c;

export function boxEdges(b: number): [number, number, number, number] {
  const r = Math.floor(b / W);
  const c = b % W;
  return [hEdge(r, c), hEdge(r + 1, c), vEdge(r, c), vEdge(r, c + 1)];
}

/** The one or two plots an edge borders. */
export const EDGE_BOXES: number[][] = Array.from({ length: EDGES }, () => []);
for (let b = 0; b < BOXES; b++) for (const e of boxEdges(b)) EDGE_BOXES[e]!.push(b);

/** Endpoints of an edge in post coordinates (x, y). */
export function edgeEnds(e: number): [[number, number], [number, number]] {
  if (e < H_EDGES) {
    const r = Math.floor(e / W);
    const c = e % W;
    return [[c, r], [c + 1, r]];
  }
  const k = e - H_EDGES;
  const r = Math.floor(k / (W + 1));
  const c = k % (W + 1);
  return [[c, r], [c, r + 1]];
}

export interface State {
  edges: boolean[];
  boxes: Owner[];
}

export const sides = (st: State, b: number) => boxEdges(b).filter((e) => st.edges[e]).length;

/** Draw edge `e` for `p`. Returns the new state and the plots it closed. */
export function draw(st: State, e: number, p: 1 | 2): { state: State; closed: number[] } {
  if (st.edges[e]) throw new Error(`edge ${e} already drawn`);
  const edges = st.edges.slice();
  edges[e] = true;
  const boxes = st.boxes.slice();
  const closed: number[] = [];
  for (const b of EDGE_BOXES[e]!) if (boxEdges(b).every((x) => edges[x])) {
    boxes[b] = p;
    closed.push(b);
  }
  return { state: { edges, boxes }, closed };
}

export const openEdges = (st: State) => st.edges.flatMap((d, e) => (d ? [] : [e]));
export const isOver = (st: State) => st.edges.every(Boolean);

/**
 * Today's board: a few fences already stand (same for everyone), placed so no
 * plot starts with more than one side, which changes the shape of every game.
 */
export function createBoard(seed: string): State {
  const rng = createRng(`fences:${seed}`);
  let st: State = { edges: Array(EDGES).fill(false), boxes: Array(BOXES).fill(0) };
  const want = rng.int(4, 6);
  for (const e of rng.shuffle([...Array(EDGES).keys()])) {
    if (st.edges.filter(Boolean).length >= want) break;
    if (EDGE_BOXES[e]!.every((b) => sides(st, b) === 0)) st = draw(st, e, YOU).state;
  }
  return st;
}

/** A move is safe when it doesn't leave any plot with three sides. */
export const isSafe = (st: State, e: number) => EDGE_BOXES[e]!.every((b) => sides(st, b) < 2);

/** How many plots the other side can grab in a row after `e` is drawn (greedy). */
export function giveaway(st: State, e: number): number {
  let cur = draw(st, e, AI).state;
  let n = 0;
  for (;;) {
    const take = openEdges(cur).find((x) => EDGE_BOXES[x]!.some((b) => sides(cur, b) === 3));
    if (take === undefined) return n;
    const r = draw(cur, take, YOU);
    n += r.closed.length;
    cur = r.state;
  }
}

/**
 * The computer: takes any plot it can close, otherwise plays a safe fence,
 * otherwise opens the shortest chain. It always grabs a whole chain, so it can
 * be beaten by giving up the last two plots of a chain on purpose.
 */
export function aiMove(st: State, seed: string): number {
  const open = openEdges(st);
  const rng = createRng(`fences-ai:${seed}:${st.edges.map((d) => (d ? 1 : 0)).join("")}`);
  const closing = open.filter((e) => EDGE_BOXES[e]!.some((b) => sides(st, b) === 3));
  if (closing.length) {
    // Prefer a fence that closes two plots at once.
    const both = closing.filter((e) => EDGE_BOXES[e]!.filter((b) => sides(st, b) === 3).length === 2);
    return rng.pick(both.length ? both : closing);
  }
  const safe = open.filter((e) => isSafe(st, e));
  if (safe.length) return rng.pick(safe);
  const costs = open.map((e) => ({ e, n: giveaway(st, e) }));
  const least = Math.min(...costs.map((c) => c.n));
  return rng.pick(costs.filter((c) => c.n === least).map((c) => c.e));
}

export interface Outcome {
  you: number;
  ai: number;
  result: "win" | "draw" | "loss";
  points: number;
  quality: number;
}

/** 50 per plot you claim, plus 400 for a win or 200 for a draw. */
export function scoreGame(st: State): Outcome {
  const you = st.boxes.filter((b) => b === YOU).length;
  const ai = st.boxes.filter((b) => b === AI).length;
  const result = you > ai ? "win" : you === ai ? "draw" : "loss";
  const points = you * 50 + (result === "win" ? 400 : result === "draw" ? 200 : 0);
  return { you, ai, result, points, quality: you / BOXES };
}
