import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Stepping Stones: a grid of numbers. Start top-left, reach bottom-right, stepping to a neighbour (up, down,
 * left, right) only when one number divides the other: 6 → 18 → 9 → 45 → 5. Every grid is built
 * around a hidden route, then searched so the shortest route is known (for a bonus) and the
 * grid isn't a free walk.
 */

export const GRIDS = 5;
export interface Grid {
  rows: number;
  cols: number;
  cells: number[];
  start: number;
  goal: number;
  /** Fewest steps from start to goal. */
  shortest: number;
  /** One shortest route (cell indexes, start to goal). */
  route: number[];
}

const PLAN: Record<DifficultyId, { size: [number, number][]; top: number[]; ms: number }> = {
  easy: { size: [[4, 4], [4, 4], [5, 4], [5, 5], [5, 5]], top: [40, 50, 60, 60, 72], ms: 75_000 },
  normal: { size: [[4, 4], [5, 4], [5, 5], [6, 5], [6, 6]], top: [60, 72, 90, 96, 99], ms: 60_000 },
  hard: { size: [[5, 5], [5, 5], [6, 5], [6, 6], [6, 6]], top: [96, 120, 144, 150, 180], ms: 60_000 },
};
export const gridMs = (d: DifficultyId) => PLAN[d].ms;

/** A step is allowed when one number divides the other (and they differ). */
export const links = (a: number, b: number) => a !== b && (a % b === 0 || b % a === 0);

export function neighbours(rows: number, cols: number, i: number): number[] {
  const r = Math.floor(i / cols);
  const c = i % cols;
  const out: number[] = [];
  if (r > 0) out.push(i - cols);
  if (r < rows - 1) out.push(i + cols);
  if (c > 0) out.push(i - 1);
  if (c < cols - 1) out.push(i + 1);
  return out;
}

/** Shortest route from start to goal through linked neighbours, or null. */
export function shortestRoute(g: Pick<Grid, "rows" | "cols" | "cells" | "start" | "goal">): number[] | null {
  const prev = new Map<number, number>([[g.start, -1]]);
  const queue = [g.start];
  while (queue.length) {
    const i = queue.shift()!;
    if (i === g.goal) {
      const route = [i];
      while (prev.get(route[0]!)! >= 0) route.unshift(prev.get(route[0]!)!);
      return route;
    }
    for (const j of neighbours(g.rows, g.cols, i)) if (!prev.has(j) && links(g.cells[i]!, g.cells[j]!)) prev.set(j, i), queue.push(j);
  }
  return null;
}

/** Cells reachable from the start. */
export function reachable(g: Pick<Grid, "rows" | "cols" | "cells" | "start">): number {
  const seen = new Set([g.start]);
  const stack = [g.start];
  while (stack.length) {
    const i = stack.pop()!;
    for (const j of neighbours(g.rows, g.cols, i)) if (!seen.has(j) && links(g.cells[i]!, g.cells[j]!)) seen.add(j), stack.push(j);
  }
  return seen.size;
}

/** A self-avoiding walk from the top-left to the bottom-right, a few steps longer than the straight way. */
function randomWalk(rng: Rng, rows: number, cols: number, extra: number): number[] | null {
  const goal = rows * cols - 1;
  const maxLen = rows + cols - 1 + extra;
  const path = [0];
  const seen = new Set([0]);
  for (let guard = 0; guard < 200 && path[path.length - 1] !== goal; guard++) {
    const at = path[path.length - 1]!;
    const options = neighbours(rows, cols, at).filter((j) => !seen.has(j) && neighbours(rows, cols, j).every((k) => k === at || !seen.has(k)));
    if (!options.length) return null;
    const dist = (j: number) => rows - 1 - Math.floor(j / cols) + (cols - 1 - (j % cols));
    const stepsLeft = maxLen - path.length;
    const viable = options.filter((j) => dist(j) <= stepsLeft - 1);
    if (!viable.length) return null;
    // Mostly head for the goal, sometimes wander.
    viable.sort((a, b) => dist(a) - dist(b));
    const j = rng.next() < 0.6 ? viable[0]! : rng.pick(viable);
    path.push(j);
    seen.add(j);
  }
  return path[path.length - 1] === goal ? path : null;
}

function divisors(v: number): number[] {
  const out: number[] = [];
  for (let d = 2; d < v; d++) if (v % d === 0) out.push(d);
  return out;
}

/** Numbers along the route: each one a multiple or a divisor of the last. */
function pathValues(rng: Rng, len: number, top: number): number[] | null {
  const out = [rng.int(2, Math.min(12, top))];
  for (let i = 1; i < len; i++) {
    const cur = out[i - 1]!;
    const ups = [2, 3, 4, 5, 6, 7].map((k) => cur * k).filter((v) => v <= top);
    const downs = divisors(cur).filter((v) => v >= 2);
    const opts = [...ups, ...downs].filter((v) => !out.slice(-3).includes(v));
    if (!opts.length) return null;
    // Alternate ups and downs so numbers don't just run away.
    const pool = downs.length && (ups.length === 0 || rng.next() < 0.5) ? downs.filter((v) => !out.slice(-3).includes(v)) : ups.filter((v) => !out.slice(-3).includes(v));
    out.push(rng.pick(pool.length ? pool : opts));
  }
  return out;
}

function makeGrid(rng: Rng, rows: number, cols: number, top: number): Grid {
  const n = rows * cols;
  for (let attempt = 0; attempt < 3000; attempt++) {
    const path = randomWalk(rng, rows, cols, rng.pick([2, 4, 4, 6]));
    if (!path) continue;
    const vals = pathValues(rng, path.length, top);
    if (!vals) continue;
    const cells = Array.from({ length: n }, () => 0);
    path.forEach((p, k) => (cells[p] = vals[k]!));
    // Fill the rest: mostly numbers that link to nothing on the route, some tempting dead ends.
    const free = rng.shuffle([...Array(n).keys()].filter((i) => !path.includes(i)));
    for (const i of free) {
      const near = neighbours(rows, cols, i).map((j) => cells[j]!).filter((v) => v > 0);
      const lure = near.length && rng.next() < 0.35;
      let v = 0;
      for (let t = 0; t < 40 && !v; t++) {
        const cand = lure ? rng.pick(near) * rng.pick([2, 3]) : rng.int(7, top);
        if (cand > top || cand < 2) continue;
        v = cand;
      }
      cells[i] = v || rng.int(7, top);
    }
    const g = { rows, cols, cells, start: 0, goal: n - 1 };
    const route = shortestRoute(g);
    if (!route) continue;
    const manhattan = rows + cols - 2;
    const steps = route.length - 1;
    // Not a free walk: the shortest way bends, and not everything is reachable.
    if (steps < manhattan + 2 && attempt < 2500) continue;
    if (reachable(g) > n * 0.8 && attempt < 2500) continue;
    return { ...g, shortest: steps, route };
  }
  // Fallback (practically unreachable): a snake of 2 → 4 → 2 … through every cell.
  const cells = Array.from({ length: n }, (_, i) => (i % 2 ? 4 : 2));
  const g = { rows, cols, cells, start: 0, goal: n - 1 };
  const route = shortestRoute(g)!;
  return { ...g, shortest: route.length - 1, route };
}

export function createGrids(seed: string, difficulty: DifficultyId = "normal"): Grid[] {
  const rng = createRng(`stepping:${seed}:${difficulty}`);
  const plan = PLAN[difficulty];
  return plan.size.map(([r, c], i) => makeGrid(rng, r, c, plan.top[i]!));
}

export interface Result extends RoundOutcome {
  solved: boolean;
  steps: number;
  shortest: number;
  base: number;
  speed: number;
  bonus: number;
  penalty: number;
  multiplier: number;
}

/** Solved: 200 + 15 per step on the shortest route, +100 for a shortest route, speed up to 200, −15 per bad tap, × combo. */
export function scoreGrid(g: Grid, solved: boolean, ms: number, steps: number, bad: number, streak: number, roundMs = 60_000): Result {
  const base = 200 + 15 * g.shortest;
  if (!solved) return { solved, steps, shortest: g.shortest, base, speed: 0, bonus: 0, penalty: 0, multiplier: 1, points: 0, quality: 0 };
  const curve: SpeedCurve = { max: 200, windowMs: roundMs, fastestMs: 4000, power: 1.4 };
  const speed = speedBonus(ms, curve);
  const bonus = steps <= g.shortest ? 100 : 0;
  const penalty = Math.min(Math.round(base / 2), bad * 15);
  const multiplier = comboMultiplier(streak);
  const quality = bad === 0 ? (bonus ? 1 : 0.85) : Math.max(0.55, 0.85 - bad * 0.05);
  return { solved, steps, shortest: g.shortest, base, speed, bonus, penalty, multiplier, points: Math.round((base + bonus + speed - penalty) * multiplier), quality };
}
