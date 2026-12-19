import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Reflect: a shape sits on one side of a mirror line. Paint its reflection on the other side.
 * The line is vertical, then horizontal, then the diagonal, and last a point (a half turn through
 * the centre). Shapes are grown as connected blobs that are never symmetric themselves, so a
 * straight copy is always wrong.
 */

export type Mirror = "v" | "h" | "d" | "p";
export const ROUNDS = 8;

export interface Plan {
  mirror: Mirror;
  cols: number;
  rows: number;
  cells: number;
  ms: number;
}

const P = (mirror: Mirror, cols: number, rows: number, cells: number, ms: number): Plan => ({ mirror, cols, rows, cells, ms });
export const PLANS: Record<DifficultyId, Plan[]> = {
  easy: [P("v", 6, 5, 4, 25_000), P("v", 6, 6, 5, 25_000), P("h", 6, 6, 4, 25_000), P("h", 6, 6, 5, 25_000), P("v", 6, 7, 6, 25_000), P("h", 5, 8, 6, 25_000), P("d", 6, 6, 4, 30_000), P("d", 6, 6, 5, 30_000)],
  normal: [P("v", 6, 5, 4, 22_000), P("v", 6, 7, 6, 22_000), P("h", 6, 6, 5, 22_000), P("h", 5, 8, 7, 22_000), P("d", 6, 6, 5, 25_000), P("d", 6, 6, 7, 28_000), P("p", 6, 6, 6, 28_000), P("p", 6, 7, 7, 28_000)],
  hard: [P("v", 6, 7, 7, 22_000), P("h", 6, 8, 8, 22_000), P("d", 7, 7, 7, 25_000), P("d", 7, 7, 9, 28_000), P("p", 6, 7, 8, 28_000), P("p", 6, 8, 9, 28_000), P("d", 7, 7, 10, 28_000), P("p", 6, 8, 10, 30_000)],
};

export interface Round extends Plan {
  index: number;
  /** Cell indices (y * cols + x) of the given shape. */
  source: number[];
  /** Where its reflection lands. */
  target: number[];
}

/** Which side a cell is on: the shape's side, the side you paint, or on the line (diagonal only). */
export function sideOf(m: Mirror, cols: number, rows: number, c: number): "source" | "target" | "axis" {
  const x = c % cols;
  const y = Math.floor(c / cols);
  if (m === "v" || m === "p") return x < cols / 2 ? "source" : "target";
  if (m === "h") return y < rows / 2 ? "source" : "target";
  return x === y ? "axis" : x < y ? "source" : "target";
}

export function reflect(m: Mirror, cols: number, rows: number, c: number): number {
  const x = c % cols;
  const y = Math.floor(c / cols);
  if (m === "v") return y * cols + (cols - 1 - x);
  if (m === "h") return (rows - 1 - y) * cols + x;
  if (m === "d") return x * cols + y;
  return (rows - 1 - y) * cols + (cols - 1 - x);
}

/** A plain copy (slid across instead of mirrored): the mistake the shapes are chosen to catch. */
function copyOf(m: Mirror, cols: number, rows: number, c: number): number {
  const x = c % cols;
  const y = Math.floor(c / cols);
  if (m === "v" || m === "p") return y * cols + x + cols / 2;
  if (m === "h") return (y + rows / 2) * cols + x;
  return x * cols + y; // the diagonal has no plain copy
}

const sorted = (a: Iterable<number>) => [...a].sort((p, q) => p - q);

function growBlob(plan: Plan, rng: Rng): number[] {
  const { mirror, cols, rows, cells } = plan;
  const ok = (c: number) => sideOf(mirror, cols, rows, c) === "source";
  const all = Array.from({ length: cols * rows }, (_, c) => c).filter(ok);
  const blob = new Set([rng.pick(all)]);
  let guard = 0;
  while (blob.size < cells && guard++ < 500) {
    const from = rng.pick([...blob]);
    const x = from % cols;
    const y = Math.floor(from / cols);
    const [dx, dy] = rng.pick([[1, 0], [-1, 0], [0, 1], [0, -1]] as const);
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
    const c = ny * cols + nx;
    if (ok(c)) blob.add(c);
  }
  return sorted(blob);
}

export function createRounds(seed: string, difficulty: DifficultyId = "normal"): Round[] {
  const rng = createRng(`reflect:${seed}:${difficulty}`);
  return PLANS[difficulty].map((plan, index) => {
    for (let attempt = 0; ; attempt++) {
      const source = growBlob(plan, rng);
      if (source.length !== plan.cells && attempt < 200) continue;
      const target = sorted(source.map((c) => reflect(plan.mirror, plan.cols, plan.rows, c)));
      const copy = sorted(source.map((c) => copyOf(plan.mirror, plan.cols, plan.rows, c)));
      // The shape must not look the same mirrored as copied, and should reach toward the line.
      if (plan.mirror !== "d" && copy.join() === target.join() && attempt < 200) continue;
      const near = source.some((c) => {
        const x = c % plan.cols;
        const y = Math.floor(c / plan.cols);
        if (plan.mirror === "v" || plan.mirror === "p") return x === plan.cols / 2 - 1;
        if (plan.mirror === "h") return y === plan.rows / 2 - 1;
        return Math.abs(x - y) === 1;
      });
      if (!near && attempt < 200) continue;
      return { ...plan, index, source, target };
    }
  });
}

export const speedCurve = (r: Plan): SpeedCurve => ({ max: 150, windowMs: r.ms, fastestMs: 1500 + r.cells * 450, power: 1.5 });

export interface Answer extends RoundOutcome {
  perfect: boolean;
  hits: number;
  extras: number;
  misses: number;
  speed: number;
  multiplier: number;
  timedOut: boolean;
}

/** Perfect: 100 + up to 150 for speed, times the combo. Otherwise up to 60 for (right - wrong) / needed. */
export function scoreAnswer(r: Round, painted: readonly number[], ms: number, streak: number, timedOut = false): Answer {
  const want = new Set(r.target);
  const hits = painted.filter((c) => want.has(c)).length;
  const extras = painted.length - hits;
  const misses = r.target.length - hits;
  const perfect = misses === 0 && extras === 0;
  if (!perfect) {
    const acc = Math.max(0, (hits - extras) / r.target.length);
    return { perfect, hits, extras, misses, speed: 0, multiplier: 1, timedOut, points: Math.round(60 * acc), quality: 0.4 * acc };
  }
  const speed = speedBonus(ms, speedCurve(r));
  const multiplier = comboMultiplier(streak);
  return { perfect, hits, extras, misses, speed, multiplier, timedOut, points: Math.round((100 + speed) * multiplier), quality: 0.5 + 0.5 * (speed / 150) };
}
