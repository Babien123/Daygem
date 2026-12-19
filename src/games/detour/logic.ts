import { createRng } from "@/platform/rng";
import { type DuelOutcome, duelOutcome, tieBreak } from "@/games/kit/duel";

/*
 * Detour: race your pawn to the far side of a 7x7 board while the computer
 * races to yours. On your turn, either step one square or drop a wall
 * (two squares long) to lengthen its route. A wall may never seal anyone in.
 * Each day two neutral walls (the same for everyone, mirrored) start on the board.
 */

export const N = 7;
export const WALLS = 6;
export type Side = "you" | "ai";
export interface Wall {
  x: number;
  y: number;
  o: "h" | "v";
}
export interface State {
  you: number;
  ai: number;
  walls: Wall[];
  left: { you: number; ai: number };
  turn: Side;
}
export type Move = { kind: "step"; to: number } | { kind: "wall"; wall: Wall };

export const xy = (i: number) => [i % N, Math.floor(i / N)] as const;
const id = (x: number, y: number) => y * N + x;
export const goalRow = (s: Side) => (s === "you" ? 0 : N - 1);
export const wallKey = (w: Wall) => `${w.o}${w.x},${w.y}`;

export function createSetup(seed: string): { state: State; seed: string } {
  const rng = createRng(`detour:${seed}`);
  const walls: Wall[] = [];
  for (let k = 0; k < 20 && walls.length < 2; k++) {
    const w: Wall = { x: rng.int(0, N - 2), y: rng.int(1, 2), o: rng.next() < 0.6 ? "h" : "v" };
    const m: Wall = { x: N - 2 - w.x, y: N - 2 - w.y, o: w.o };
    if (w.x === m.x && w.y === m.y) continue;
    const st: State = { you: id(3, N - 1), ai: id(3, 0), walls: [w], left: { you: 0, ai: 0 }, turn: "you" };
    if (!canPlace(st, m)) continue;
    walls.push(w, m);
  }
  return { state: { you: id(3, N - 1), ai: id(3, 0), walls, left: { you: WALLS, ai: WALLS }, turn: "you" }, seed };
}

/** Is the step between neighbouring squares a and b blocked by a wall? */
export function blocked(walls: Wall[], a: number, b: number): boolean {
  const [ax, ay] = xy(a);
  const [bx, by] = xy(b);
  if (ax === bx) {
    const y = Math.min(ay, by);
    return walls.some((w) => w.o === "h" && w.y === y && (w.x === ax || w.x === ax - 1));
  }
  const x = Math.min(ax, bx);
  return walls.some((w) => w.o === "v" && w.x === x && (w.y === ay || w.y === ay - 1));
}

function neighbours(walls: Wall[], i: number): number[] {
  const [x, y] = xy(i);
  const out: number[] = [];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
    const j = id(nx, ny);
    if (!blocked(walls, i, j)) out.push(j);
  }
  return out;
}

/** Shortest number of steps to the goal row, ignoring the other pawn (Infinity if sealed). */
export function distance(walls: Wall[], from: number, side: Side): number {
  return pathTo(walls, from, side)?.length ?? Infinity;
}

/** The squares of a shortest route to the goal row (not including the start). */
export function pathTo(walls: Wall[], from: number, side: Side): number[] | null {
  const goal = goalRow(side);
  if (xy(from)[1] === goal) return [];
  const prev = new Map<number, number>([[from, -1]]);
  const q = [from];
  for (let h = 0; h < q.length; h++) {
    const i = q[h]!;
    for (const j of neighbours(walls, i)) {
      if (prev.has(j)) continue;
      prev.set(j, i);
      if (xy(j)[1] === goal) {
        const path = [j];
        let k = i;
        while (k !== from) (path.unshift(k), (k = prev.get(k)!));
        return path;
      }
      q.push(j);
    }
  }
  return null;
}

export function canPlace(st: State, w: Wall): boolean {
  if (w.x < 0 || w.y < 0 || w.x > N - 2 || w.y > N - 2) return false;
  for (const o of st.walls) {
    if (o.x === w.x && o.y === w.y) return false; // same spot (crossing or overlapping)
    if (o.o === w.o && w.o === "h" && o.y === w.y && Math.abs(o.x - w.x) === 1) return false;
    if (o.o === w.o && w.o === "v" && o.x === w.x && Math.abs(o.y - w.y) === 1) return false;
  }
  const walls = [...st.walls, w];
  return distance(walls, st.you, "you") < Infinity && distance(walls, st.ai, "ai") < Infinity;
}

export function steps(st: State, side: Side = st.turn): number[] {
  const me = side === "you" ? st.you : st.ai;
  const them = side === "you" ? st.ai : st.you;
  const out: number[] = [];
  for (const j of neighbours(st.walls, me)) {
    if (j !== them) {
      out.push(j);
      continue;
    }
    // Jump over the other pawn, or slip past it sideways if a wall is behind it.
    const [mx, my] = xy(me);
    const [tx, ty] = xy(them);
    const bx = tx + (tx - mx);
    const by = ty + (ty - my);
    const behind = bx >= 0 && by >= 0 && bx < N && by < N ? id(bx, by) : -1;
    if (behind >= 0 && !blocked(st.walls, them, behind)) out.push(behind);
    else for (const k of neighbours(st.walls, them)) if (k !== me && !out.includes(k)) out.push(k);
  }
  return out;
}

export function apply(st: State, m: Move): State {
  const next: Side = st.turn === "you" ? "ai" : "you";
  if (m.kind === "step") return { ...st, [st.turn]: m.to, turn: next } as State;
  return { ...st, walls: [...st.walls, m.wall], left: { ...st.left, [st.turn]: st.left[st.turn] - 1 }, turn: next };
}

export function winner(st: State): Side | null {
  if (xy(st.you)[1] === goalRow("you")) return "you";
  if (xy(st.ai)[1] === goalRow("ai")) return "ai";
  return null;
}

/** Walls worth considering: ones that touch the opponent's shortest route. */
function wallCandidates(st: State, side: Side): Wall[] {
  if (st.left[side] <= 0) return [];
  const opp: Side = side === "you" ? "ai" : "you";
  const from = opp === "you" ? st.you : st.ai;
  const path = [from, ...(pathTo(st.walls, from, opp) ?? [])];
  const seen = new Set<string>();
  const out: Wall[] = [];
  for (let k = 0; k + 1 < path.length; k++) {
    const [ax, ay] = xy(path[k]!);
    const [bx, by] = xy(path[k + 1]!);
    const opts: Wall[] =
      ax === bx
        ? [{ x: ax, y: Math.min(ay, by), o: "h" }, { x: ax - 1, y: Math.min(ay, by), o: "h" }]
        : [{ x: Math.min(ax, bx), y: ay, o: "v" }, { x: Math.min(ax, bx), y: ay - 1, o: "v" }];
    for (const w of opts) {
      const key = wallKey(w);
      if (seen.has(key)) continue;
      seen.add(key);
      if (canPlace(st, w)) out.push(w);
    }
  }
  return out;
}

export function movesFor(st: State): Move[] {
  return [...steps(st).map((to): Move => ({ kind: "step", to })), ...wallCandidates(st, st.turn).map((wall): Move => ({ kind: "wall", wall }))];
}

/** From `side`'s point of view. Being on move is worth about half a step. */
function evaluate(st: State, side: Side): number {
  const opp: Side = side === "you" ? "ai" : "you";
  const w = winner(st);
  if (w) return w === side ? 10000 : -10000;
  const me = distance(st.walls, side === "you" ? st.you : st.ai, side);
  const them = distance(st.walls, opp === "you" ? st.you : st.ai, opp);
  const tempo = st.turn === side ? 0.5 : -0.5;
  return (them - me + tempo) * 100 + (st.left[side] - st.left[opp]) * 18;
}

function negamax(st: State, depth: number, alpha: number, beta: number): number {
  const side = st.turn;
  if (depth === 0 || winner(st)) return evaluate(st, side);
  let best = -Infinity;
  for (const m of movesFor(st)) {
    const v = -negamax(apply(st, m), depth - 1, -beta, -alpha);
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best;
}

export function aiMove(st: State, seed: string, depth = 3): Move {
  const ms = movesFor(st);
  const side = st.turn;
  // Take a winning step at once.
  for (const m of ms) if (m.kind === "step" && xy(m.to)[1] === goalRow(side)) return m;
  // Steps first so that, all else equal, it would rather walk than wall.
  let best = -Infinity;
  let pick = ms[0]!;
  const ply = st.walls.length * 100 + st.you + st.ai;
  for (const m of ms) {
    const bias = m.kind === "wall" ? -6 : 0;
    const v = -negamax(apply(st, m), depth - 1, -Infinity, Infinity) + bias + tieBreak(seed, ply, m.kind === "step" ? m.to : 100 + m.wall.x * 10 + m.wall.y + (m.wall.o === "h" ? 50 : 0)) * 4;
    if (v > best) (best = v), (pick = m);
  }
  return pick;
}

export function scoreGame(st: State): DuelOutcome {
  const w = winner(st);
  const aiDist = distance(st.walls, st.ai, "ai");
  if (w === "you") return duelOutcome("win", 30 * st.left.you + 25 * aiDist, 0);
  const rows = N - 1 - xy(st.you)[1];
  return duelOutcome("loss", 0, rows * 45);
}
