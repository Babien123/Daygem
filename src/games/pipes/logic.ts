import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Pipes: every tile of a square board holds a piece of pipe. Tap a tile to turn it a quarter turn
 * clockwise until water from the source reaches every outlet (the dead ends).
 *
 * Boards are built from a random spanning tree of the grid, so a solution always exists and, once
 * every tile is connected, no pipe can point off the board or into a wall: a fully lit board is solved.
 * Tiles are then turned at random. Par is the fewest taps that turns each tile back to the built solution.
 */

/** Arm bits. */
export const N = 1;
export const E = 2;
export const S = 4;
export const W = 8;
const DIRS = [
  { bit: N, dx: 0, dy: -1, opp: S },
  { bit: E, dx: 1, dy: 0, opp: W },
  { bit: S, dx: 0, dy: 1, opp: N },
  { bit: W, dx: -1, dy: 0, opp: E },
] as const;

export const BOARDS = 5;
export const PLANS: Record<DifficultyId, { n: number; ms: number }[]> = {
  easy: [{ n: 4, ms: 45_000 }, { n: 4, ms: 45_000 }, { n: 5, ms: 65_000 }, { n: 5, ms: 65_000 }, { n: 5, ms: 65_000 }],
  normal: [{ n: 4, ms: 35_000 }, { n: 5, ms: 50_000 }, { n: 5, ms: 50_000 }, { n: 6, ms: 75_000 }, { n: 6, ms: 75_000 }],
  hard: [{ n: 5, ms: 45_000 }, { n: 6, ms: 65_000 }, { n: 6, ms: 65_000 }, { n: 7, ms: 95_000 }, { n: 7, ms: 95_000 }],
};

/** Turn a tile a quarter turn clockwise. */
export const rotate = (m: number) => ((m << 1) | (m >> 3)) & 15;
export const rotateBy = (m: number, k: number) => {
  let r = m;
  for (let i = 0; i < ((k % 4) + 4) % 4; i++) r = rotate(r);
  return r;
};
/** Fewest clockwise taps from `from` to `to` (they must be the same piece). */
export function tapsBetween(from: number, to: number): number {
  for (let k = 0; k < 4; k++) if (rotateBy(from, k) === to) return k;
  return -1;
}
const arms = (m: number) => DIRS.filter((d) => m & d.bit).length;

export interface Board {
  index: number;
  n: number;
  ms: number;
  source: number;
  /** The built solution, tile by tile. */
  solution: number[];
  /** What the player starts with. */
  start: number[];
  par: number;
  outlets: number[];
}

function spanningTree(n: number, rng: Rng): number[] {
  const masks = new Array<number>(n * n).fill(0);
  const inTree = new Array<boolean>(n * n).fill(false);
  const start = rng.int(0, n * n - 1);
  inTree[start] = true;
  const frontier: [number, number][] = [];
  const pushEdges = (c: number) => {
    const x = c % n;
    const y = Math.floor(c / n);
    DIRS.forEach((d, k) => {
      const nx = x + d.dx;
      const ny = y + d.dy;
      if (nx >= 0 && ny >= 0 && nx < n && ny < n && !inTree[ny * n + nx]) frontier.push([c, k]);
    });
  };
  pushEdges(start);
  let added = 1;
  while (added < n * n) {
    const i = rng.int(0, frontier.length - 1);
    const [c, k] = frontier[i]!;
    frontier.splice(i, 1);
    const d = DIRS[k]!;
    const t = c + d.dy * n + d.dx;
    if (inTree[t]) continue;
    // Keep four-way crossings rare: they never need turning, so they are dead tiles.
    if (arms(masks[c]!) >= 3 && rng.next() < 0.85 && frontier.some(([cc, kk]) => !inTree[cc + DIRS[kk]!.dy * n + DIRS[kk]!.dx] && arms(masks[cc]!) < 3)) {
      frontier.push([c, k]);
      continue;
    }
    masks[c]! |= d.bit;
    masks[t]! |= d.opp;
    inTree[t] = true;
    added++;
    pushEdges(t);
  }
  return masks;
}

/** Tiles reached by water from the source, given the current masks. */
export function flow(masks: readonly number[], n: number, source: number): Set<number> {
  const lit = new Set([source]);
  const queue = [source];
  while (queue.length) {
    const c = queue.shift()!;
    const x = c % n;
    const y = Math.floor(c / n);
    for (const d of DIRS) {
      if (!(masks[c]! & d.bit)) continue;
      const nx = x + d.dx;
      const ny = y + d.dy;
      if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
      const t = ny * n + nx;
      if (!(masks[t]! & d.opp) || lit.has(t)) continue;
      lit.add(t);
      queue.push(t);
    }
  }
  return lit;
}

/** Steps from the source along the pipes, for the flow animation. */
export function depths(masks: readonly number[], n: number, source: number): number[] {
  const out = new Array<number>(n * n).fill(0);
  const seen = new Set([source]);
  let layer = [source];
  let k = 0;
  while (layer.length) {
    const next: number[] = [];
    for (const c of layer) {
      out[c] = k;
      const x = c % n;
      const y = Math.floor(c / n);
      for (const d of DIRS) {
        if (!(masks[c]! & d.bit)) continue;
        const nx = x + d.dx;
        const ny = y + d.dy;
        if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
        const t = ny * n + nx;
        if (!(masks[t]! & d.opp) || seen.has(t)) continue;
        seen.add(t);
        next.push(t);
      }
    }
    layer = next;
    k++;
  }
  return out;
}

/** The side the water comes in through, for the flow animation: 0 for the source and for dry tiles. */
export function inlet(masks: readonly number[], steps: readonly number[], n: number, c: number): number {
  if (!steps[c]) return 0;
  const x = c % n;
  const y = Math.floor(c / n);
  const from = DIRS.find((d) => {
    const nx = x + d.dx;
    const ny = y + d.dy;
    if (!(masks[c]! & d.bit) || nx < 0 || ny < 0 || nx >= n || ny >= n) return false;
    const t = ny * n + nx;
    return !!(masks[t]! & d.opp) && steps[t] === steps[c]! - 1;
  });
  return from?.bit ?? 0;
}

export const isSolved = (masks: readonly number[], n: number, source: number) => flow(masks, n, source).size === n * n;

export function createBoards(seed: string, difficulty: DifficultyId = "normal"): Board[] {
  const rng = createRng(`pipes:${seed}:${difficulty}`);
  return PLANS[difficulty].map(({ n, ms }, index) => {
    for (;;) {
      const solution = spanningTree(n, rng);
      const outlets = solution.map((m, c) => (arms(m) === 1 ? c : -1)).filter((c) => c >= 0);
      // The source sits on a tile with at least two arms, near the middle, so water fans out.
      const mid = (n - 1) / 2;
      const cands = solution.map((m, c) => ({ c, m, d: Math.abs((c % n) - mid) + Math.abs(Math.floor(c / n) - mid) })).filter((t) => arms(t.m) >= 2 && t.d <= n / 2);
      if (!cands.length || outlets.length < n - 1) continue;
      const source = rng.pick(cands).c;
      const start = solution.map((m) => rotateBy(m, rng.int(0, 3)));
      const par = start.reduce((t, m, c) => t + tapsBetween(m, solution[c]!), 0);
      // Enough to do, and not already lit.
      if (par < n * n * 0.75 || flow(start, n, source).size > (n * n) / 3) continue;
      return { index, n, ms, source, solution, start, par, outlets: outlets.filter((c) => c !== source) };
    }
  });
}

export interface Result extends RoundOutcome {
  solved: boolean;
  taps: number;
  lit: number;
  speed: number;
  tidy: number;
  multiplier: number;
}

export const speedCurve = (b: Board): SpeedCurve => ({ max: 150, windowMs: b.ms, fastestMs: b.n * b.n * 300, power: 1.5 });
export const TIDY_MAX = 60;

/** Solved: 100 + up to 150 for speed + up to 60 for few extra taps, times the combo. Unsolved: up to 40 for the share that flows. */
export function scoreBoard(b: Board, solved: boolean, taps: number, lit: number, ms: number, streak: number): Result {
  if (!solved) {
    const share = lit / (b.n * b.n);
    const points = Math.round(40 * share);
    return { solved, taps, lit, speed: 0, tidy: 0, multiplier: 1, points, quality: 0.3 * share };
  }
  const speed = speedBonus(ms, speedCurve(b));
  const tidy = Math.max(0, TIDY_MAX - 6 * Math.max(0, taps - b.par));
  const multiplier = comboMultiplier(streak);
  return { solved, taps, lit, speed, tidy, multiplier, points: Math.round((100 + speed + tidy) * multiplier), quality: 0.5 + 0.3 * (speed / 150) + 0.2 * (tidy / TIDY_MAX) };
}
