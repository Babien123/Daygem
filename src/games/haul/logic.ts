import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId } from "@/platform/types";
import { type PuzzleScore, scorePuzzle } from "@/games/kit/logic-score";

/**
 * Haul: push every crate onto a pad. You can only push (never pull), one crate at a time.
 * Levels are built backwards: start with the crates on their pads and pull them away as far
 * as possible (a breadth-first search over pulls), so every level is solvable. The par is the
 * true minimum number of steps, found by a breadth-first search forwards.
 */

/** [board size incl. the outer wall, crates, minimum pushes] per level, by difficulty. */
export const LEVELS_BY: Record<DifficultyId, [number, number, number][]> = {
  easy: [[6, 1, 4], [7, 2, 5], [7, 2, 7]],
  normal: [[7, 2, 6], [7, 2, 9], [8, 3, 10]],
  hard: [[8, 2, 12], [8, 3, 13], [8, 3, 16]],
};

export interface Level {
  size: number;
  /** true = wall, row-major. */
  walls: boolean[];
  goals: number[];
  crates: number[];
  player: number;
  /** Fewest steps that solve it. */
  par: number;
  /** Pushes on the generator's line (the farthest the crates could be pulled). */
  pushes: number;
}

const dirs = (n: number) => [-n, 1, n, -1];

/** Cells the player can reach without pushing anything. */
export function reach(n: number, walls: readonly boolean[], crates: ReadonlySet<number> | readonly number[], from: number): number[] {
  const blocked = crates instanceof Set ? crates : new Set(crates as number[]);
  const seen = new Set([from]);
  const q = [from];
  for (let h = 0; h < q.length; h++) {
    for (const d of dirs(n)) {
      const x = q[h]! + d;
      if (walls[x] || blocked.has(x) || seen.has(x)) continue;
      seen.add(x);
      q.push(x);
    }
  }
  return q;
}

const key = (crates: readonly number[], p: number) => {
  let k = 0;
  for (const c of [...crates].sort((a, b) => a - b)) k = k * 64 + c;
  return k * 64 + p;
};

/** A shortest list of steps (directions) that puts every crate on a pad, or null if none within `cap` states. */
export function solvePath(n: number, walls: readonly boolean[], goals: readonly number[], crates: readonly number[], player: number, cap = 400_000): Dir[] | null {
  const goal = new Set(goals);
  const D = dirs(n);
  // A crate pushed into a corner that isn't a pad can never move again.
  const dead = deadSquares(n, walls, goals);
  const start = [...crates].sort((a, b) => a - b);
  const k0 = key(start, player);
  // Parent of each seen state, as parentKey * 4 + direction (-1 for the start).
  const parent = new Map<number, number>([[k0, -1]]);
  let frontier: [number[], number, number][] = [[start, player, k0]];
  while (frontier.length) {
    const next: [number[], number, number][] = [];
    for (const [cs, p, kk] of frontier) {
      if (cs.every((c) => goal.has(c))) {
        const path: Dir[] = [];
        for (let at = kk; parent.get(at)! >= 0; ) {
          const v = parent.get(at)!;
          path.push((v % 4) as Dir);
          at = Math.floor(v / 4);
        }
        return path.reverse();
      }
      for (let di = 0; di < 4; di++) {
        const d = D[di]!;
        const t = p + d;
        if (walls[t]) continue;
        const ci = cs.indexOf(t);
        let ncs = cs;
        if (ci >= 0) {
          const b = t + d;
          if (walls[b] || cs.includes(b) || dead[b]) continue;
          ncs = cs.map((c, j) => (j === ci ? b : c)).sort((a, b2) => a - b2);
        }
        const k = key(ncs, t);
        if (parent.has(k)) continue;
        parent.set(k, kk * 4 + di);
        next.push([ncs, t, k]);
      }
    }
    if (parent.size > cap) return null;
    frontier = next;
  }
  return null;
}

/** Floor squares that aren't pads and are boxed in on a vertical and a horizontal side: a crate there is stuck for good. */
export function deadSquares(n: number, walls: readonly boolean[], goals: readonly number[]): boolean[] {
  const goal = new Set(goals);
  return walls.map((w, i) => {
    if (w || goal.has(i)) return false;
    const v = walls[i - n] || walls[i + n];
    const h = walls[i - 1] || walls[i + 1];
    return !!(v && h);
  });
}

/** Fewest steps to put every crate on a pad, or -1 if it can't be done within `cap` states. */
export function solveSteps(n: number, walls: readonly boolean[], goals: readonly number[], crates: readonly number[], player: number, cap = 400_000): number {
  const path = solvePath(n, walls, goals, crates, player, cap);
  return path ? path.length : -1;
}

function room(n: number, rng: Rng): boolean[] | null {
  const walls = Array.from({ length: n * n }, (_, i) => {
    const r = Math.floor(i / n);
    const c = i % n;
    return r === 0 || c === 0 || r === n - 1 || c === n - 1;
  });
  const inner = (n - 2) * (n - 2);
  const blocks = Math.round(inner * rng.range(0.12, 0.2));
  for (let b = 0; b < blocks; b++) {
    const r = rng.int(1, n - 2);
    const c = rng.int(1, n - 2);
    walls[r * n + c] = true;
    // Sometimes a short wall instead of a pillar.
    if (rng.next() < 0.3) {
      const [dr, dc] = rng.pick([[0, 1], [1, 0]] as const);
      const rr = r + dr;
      const cc = c + dc;
      if (rr < n - 1 && cc < n - 1) walls[rr * n + cc] = true;
    }
  }
  const floor = walls.flatMap((w, i) => (w ? [] : [i]));
  if (!floor.length) return null;
  // Keep the largest open area only.
  let best: number[] = [];
  const done = new Set<number>();
  for (const f of floor) {
    if (done.has(f)) continue;
    const area = reach(n, walls, [], f);
    area.forEach((a) => done.add(a));
    if (area.length > best.length) best = area;
  }
  const keep = new Set(best);
  if (keep.size < inner * 0.62) return null;
  return walls.map((w, i) => w || !keep.has(i));
}

function attempt(n: number, k: number, minPush: number, rng: Rng): Level | null {
  const walls = room(n, rng);
  if (!walls) return null;
  const floor = walls.flatMap((w, i) => (w ? [] : [i]));
  // Pads away from corners, so the level isn't trivially stuck.
  const open = floor.filter((i) => dirs(n).filter((d) => !walls[i + d]).length >= 3);
  if (open.length < k + 2) return null;
  const goals = rng.shuffle(open).slice(0, k).sort((a, b) => a - b);
  const D = dirs(n);
  // Breadth-first over pulls, starting from the solved position (player anywhere).
  type St = { cs: number[]; p: number };
  const canon = (cs: readonly number[], p: number) => Math.min(...reach(n, walls, cs, p));
  const seen = new Set<number>();
  let layer: St[] = [];
  const goalSet = new Set(goals);
  for (const f of floor) {
    if (goalSet.has(f)) continue;
    const c = canon(goals, f);
    const kk = key(goals, c);
    if (seen.has(kk)) continue;
    seen.add(kk);
    layer.push({ cs: goals, p: c });
  }
  let depth = 0;
  let deepest: St[] = layer;
  while (layer.length && seen.size < 30_000) {
    const next: St[] = [];
    for (const { cs, p } of layer) {
      const area = new Set(reach(n, walls, cs, p));
      for (let ci = 0; ci < cs.length; ci++) {
        const b = cs[ci]!;
        for (const d of D) {
          // Player stands at b+d and steps to b+2d, dragging the crate to b+d.
          const pp = b + d;
          const to = b + 2 * d;
          if (!area.has(pp) || walls[to] || cs.includes(to)) continue;
          const ncs = cs.map((c, j) => (j === ci ? pp : c));
          const c = canon(ncs, to);
          const kk = key(ncs, c);
          if (seen.has(kk)) continue;
          seen.add(kk);
          next.push({ cs: ncs, p: c });
        }
      }
    }
    if (!next.length) break;
    depth++;
    layer = next;
    deepest = next;
  }
  if (depth < minPush) return null;
  // Of the deepest positions, prefer ones with no crate already on a pad.
  const onPad = (s: St) => s.cs.filter((c) => goalSet.has(c)).length;
  const fewest = Math.min(...deepest.map(onPad));
  if (fewest > 0) return null;
  const pickFrom = deepest.filter((s) => onPad(s) === fewest);
  const st = rng.pick(pickFrom);
  const area = reach(n, walls, st.cs, st.p);
  const player = rng.pick(area);
  const crates = [...st.cs].sort((a, b) => a - b);
  const par = solveSteps(n, walls, goals, crates, player);
  if (par < 0) return null;
  return { size: n, walls, goals, crates, player, par, pushes: depth };
}

export function createLevels(seed: string, difficulty: DifficultyId = "normal"): Level[] {
  const rng = createRng(difficulty === "normal" ? `haul:${seed}` : `haul:${difficulty}:${seed}`);
  return LEVELS_BY[difficulty].map(([n, k, minPush]) => {
    for (;;) {
      const l = attempt(n, k, minPush, rng);
      if (l) return l;
    }
  });
}

export type Dir = 0 | 1 | 2 | 3; // up, right, down, left

export interface Position {
  player: number;
  crates: number[];
}

/** One step in a direction; null if blocked. `pushed` is set when a crate moved. */
export function step(l: Level, pos: Position, dir: Dir): (Position & { pushed: boolean }) | null {
  const d = dirs(l.size)[dir]!;
  const t = pos.player + d;
  if (l.walls[t]) return null;
  const ci = pos.crates.indexOf(t);
  if (ci < 0) return { player: t, crates: pos.crates, pushed: false };
  const b = t + d;
  if (l.walls[b] || pos.crates.includes(b)) return null;
  return { player: t, crates: pos.crates.map((c, j) => (j === ci ? b : c)), pushed: true };
}

/** Steps (as directions) to walk to `to` without pushing, or null if unreachable. */
export function walkPath(l: Level, pos: Position, to: number): Dir[] | null {
  const n = l.size;
  const D = dirs(n);
  const prev = new Map<number, [number, Dir]>([[pos.player, [-1, 0]]]);
  const q = [pos.player];
  for (let h = 0; h < q.length; h++) {
    const c = q[h]!;
    if (c === to) break;
    D.forEach((d, k) => {
      const x = c + d;
      if (l.walls[x] || pos.crates.includes(x) || prev.has(x)) return;
      prev.set(x, [c, k as Dir]);
      q.push(x);
    });
  }
  if (!prev.has(to)) return null;
  const path: Dir[] = [];
  for (let c = to; c !== pos.player; ) {
    const [p, k] = prev.get(c)!;
    path.push(k);
    c = p;
  }
  return path.reverse();
}

export const isSolved = (l: Level, crates: readonly number[]) => crates.every((c) => l.goals.includes(c));

/** Up to 250 for matching the par, less 15 per step over it. */
export const EFFICIENCY_MAX = 250;
export const efficiency = (par: number, moves: number) => Math.max(0, EFFICIENCY_MAX - Math.max(0, moves - par) * 15);
export const parMs = (l: Level) => 15_000 + l.par * 1_400;

export type HaulScore = PuzzleScore & { moves: number; par: number };

export function scoreLevel(l: Level, solved: boolean, ms: number, moves: number, hints = 0): HaulScore {
  const bonus = solved ? efficiency(l.par, moves) : 0;
  return { ...scorePuzzle({ solved, ms, parMs: parMs(l), bonus, bonusMax: EFFICIENCY_MAX, mistakes: hints, mistakeCost: HINT_COST }), moves, par: l.par };
}

/** The first step of a shortest solution from here, or null when the crates are stuck for good. */
export function hintStep(l: Level, pos: Position): Dir | null {
  const path = solvePath(l.size, l.walls, l.goals, pos.crates, pos.player);
  return path && path.length ? path[0]! : null;
}

/** Crates (by index) sitting in a dead square: they can never reach a pad. */
export function stuckCrates(l: Level, crates: readonly number[]): number[] {
  const dead = deadSquares(l.size, l.walls, l.goals);
  return crates.flatMap((c, j) => (dead[c] ? [j] : []));
}

export const HINT_COST = 40;
