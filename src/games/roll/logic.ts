import { apply, compose, DOWN, EAST, invert, NORTH, type Rot, rollRot, ROTATIONS, rotKey, SOUTH, UP, type Vec, vkey, WEST } from "@/games/kit/spatial-cube";
import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Roll: tip a die across a board, one square at a time, so it stops on the gem with the right
 * number on top. The die is a real cube: every roll turns it a quarter turn over its leading edge,
 * so the number on top follows from the moves. Boards are checked by a breadth-first search over
 * (square, orientation); par is the fewest rolls that solve it.
 */

/** Standard die: opposite faces add to seven, and 1, 2, 3 run anticlockwise round their corner. */
export const PIPS: Record<string, number> = {
  [vkey(UP)]: 1,
  [vkey(DOWN)]: 6,
  [vkey(SOUTH)]: 2,
  [vkey(NORTH)]: 5,
  [vkey(EAST)]: 3,
  [vkey(WEST)]: 4,
};

export type Dir = "north" | "east" | "south" | "west";
export const DIR_VEC: Record<Dir, Vec> = { north: NORTH, east: EAST, south: SOUTH, west: WEST };
export const DIRS: readonly Dir[] = ["north", "east", "south", "west"];

export interface Plan {
  n: number;
  walls: number;
  par: [number, number];
  /** Extra rolls beyond the straight-line distance, so the die has to be turned on the way. */
  twist: number;
  ms: number;
}
const P = (n: number, walls: number, lo: number, hi: number, twist: number, ms: number): Plan => ({ n, walls, par: [lo, hi], twist, ms });
export const PLANS: Record<DifficultyId, Plan[]> = {
  easy: [P(5, 2, 2, 3, 0, 40_000), P(5, 3, 3, 4, 0, 40_000), P(5, 4, 4, 5, 1, 45_000), P(5, 4, 4, 5, 1, 45_000), P(5, 5, 5, 6, 2, 50_000), P(5, 5, 5, 6, 2, 50_000)],
  normal: [P(5, 3, 3, 4, 0, 35_000), P(5, 4, 4, 5, 1, 40_000), P(5, 5, 5, 6, 2, 45_000), P(6, 6, 6, 7, 2, 50_000), P(6, 7, 7, 8, 3, 55_000), P(6, 8, 7, 9, 3, 60_000)],
  hard: [P(5, 4, 5, 6, 2, 40_000), P(6, 6, 6, 7, 2, 45_000), P(6, 7, 7, 8, 3, 50_000), P(6, 8, 8, 9, 3, 55_000), P(7, 9, 8, 10, 4, 60_000), P(7, 10, 9, 11, 4, 65_000)],
};
export const BOARDS = 6;

export interface Die {
  x: number;
  y: number;
  r: Rot;
}

export interface Board {
  index: number;
  n: number;
  ms: number;
  walls: number[];
  start: Die;
  gem: number;
  /** The number that must be on top when the die stops on the gem. */
  want: number;
  par: number;
  /** One shortest solution, for tests. */
  solution: Dir[];
}

export const topOf = (r: Rot) => PIPS[vkey(apply(invert(r), UP))]!;
/** The number on a world-facing side (for drawing and hints). */
export const faceOf = (r: Rot, world: Vec) => PIPS[vkey(apply(invert(r), world))]!;

/** Roll the die one square. Returns null if it would leave the board or hit a wall. */
export function step(die: Die, dir: Dir, n: number, walls: ReadonlySet<number>): Die | null {
  const v = DIR_VEC[dir];
  const x = die.x + v[0];
  const y = die.y + v[1];
  if (x < 0 || y < 0 || x >= n || y >= n || walls.has(y * n + x)) return null;
  return { x, y, r: compose(rollRot(v), die.r) };
}

const stateKey = (d: Die) => `${d.x},${d.y}|${rotKey(d.r)}`;

/** Fewest rolls from `start` to every reachable (square, orientation), with the path. */
export function search(start: Die, n: number, walls: ReadonlySet<number>) {
  const seen = new Map<string, { die: Die; dist: number; path: Dir[] }>([[stateKey(start), { die: start, dist: 0, path: [] }]]);
  const queue = [seen.get(stateKey(start))!];
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i]!;
    for (const d of DIRS) {
      const nx = step(cur.die, d, n, walls);
      if (!nx) continue;
      const k = stateKey(nx);
      if (seen.has(k)) continue;
      const rec = { die: nx, dist: cur.dist + 1, path: [...cur.path, d] };
      seen.set(k, rec);
      queue.push(rec);
    }
  }
  return [...seen.values()];
}

/** Fewest rolls to put `want` on top on square `gem`, or -1. */
export function bestFor(start: Die, n: number, walls: ReadonlySet<number>, gem: number, want: number): number {
  const hits = search(start, n, walls).filter((s) => s.die.y * n + s.die.x === gem && topOf(s.die.r) === want);
  return hits.length ? Math.min(...hits.map((h) => h.dist)) : -1;
}

export function createBoards(seed: string, difficulty: DifficultyId = "normal"): Board[] {
  const rng = createRng(`roll:${seed}:${difficulty}`);
  return PLANS[difficulty].map((plan, index) => {
    const { n } = plan;
    for (let attempt = 0; ; attempt++) {
      const cells = rng.shuffle(Array.from({ length: n * n }, (_, c) => c));
      const walls = cells.slice(0, plan.walls);
      const wallSet = new Set(walls);
      const s = cells[plan.walls]!;
      const start: Die = { x: s % n, y: Math.floor(s / n), r: rng.pick(ROTATIONS) };
      const all = search(start, n, wallSet);
      // Best distance to each (square, top number).
      const best = new Map<string, (typeof all)[number]>();
      for (const st of all) {
        const k = `${st.die.y * n + st.die.x}:${topOf(st.die.r)}`;
        const b = best.get(k);
        if (!b || st.dist < b.dist) best.set(k, st);
      }
      // Relax the twist on stubborn seeds so generation always ends.
      const twist = attempt > 40 ? 0 : plan.twist;
      const cands = [...best.entries()].filter(([k, st]) => {
        const gem = Number(k.split(":")[0]);
        if (gem === s) return false;
        const manhattan = Math.abs(st.die.x - start.x) + Math.abs(st.die.y - start.y);
        return st.dist >= plan.par[0] && st.dist <= plan.par[1] && st.dist >= manhattan + twist;
      });
      if (!cands.length) continue;
      const [k, st] = rng.pick(cands);
      const [gem, want] = k.split(":").map(Number) as [number, number];
      // Not already the top number at the start, so the first idea isn't automatically right.
      if (topOf(start.r) === want && attempt < 40) continue;
      return { index, n, ms: plan.ms, walls: walls.sort((a, b) => a - b), start, gem, want, par: st.dist, solution: st.path };
    }
  });
}

export const speedCurve = (b: Board): SpeedCurve => ({ max: 100, windowMs: b.ms, fastestMs: b.par * 450, power: 1.5 });
export const TIDY_MAX = 100;

export interface Result extends RoundOutcome {
  solved: boolean;
  moves: number;
  speed: number;
  tidy: number;
  multiplier: number;
}

/** Solved: 100 + up to 100 for matching par (25 less per extra roll) + up to 100 for speed, times the combo. */
export function scoreBoard(b: Board, solved: boolean, moves: number, ms: number, streak: number): Result {
  if (!solved) return { solved, moves, speed: 0, tidy: 0, multiplier: 1, points: 0, quality: 0 };
  const tidy = Math.max(0, TIDY_MAX - 25 * Math.max(0, moves - b.par));
  const speed = speedBonus(ms, speedCurve(b));
  const multiplier = comboMultiplier(streak);
  return { solved, moves, speed, tidy, multiplier, points: Math.round((100 + tidy + speed) * multiplier), quality: 0.4 + 0.35 * (tidy / TIDY_MAX) + 0.25 * (speed / 100) };
}

