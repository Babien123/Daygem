import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Slices: a round pie of numbered wedges. Make exactly k cuts (along the lines between wedges)
 * so the k slices all add up to the same total. Every pie is generated from k equal runs, then
 * checked so it has exactly one way to cut it.
 *
 * Cut c sits between wedge c and wedge c + 1 (wrapping round).
 */

export const PIES = 5;
export interface Pie {
  wedges: number[];
  k: number;
  /** Sum each slice must have. */
  share: number;
  /** The one valid set of cuts, sorted. */
  cuts: number[];
}

const PLAN: Record<DifficultyId, { n: number[]; k: number[]; top: number[]; ms: number }> = {
  easy: { n: [6, 8, 8, 10, 10], k: [2, 2, 3, 3, 3], top: [6, 7, 8, 9, 9], ms: 75_000 },
  normal: { n: [8, 10, 11, 12, 14], k: [2, 3, 3, 4, 4], top: [9, 9, 12, 12, 15], ms: 60_000 },
  hard: { n: [10, 12, 13, 14, 16], k: [3, 3, 4, 4, 5], top: [12, 15, 15, 19, 19], ms: 60_000 },
};
export const pieMs = (d: DifficultyId) => PLAN[d].ms;

/** The slices a set of cuts makes, as lists of wedge indexes (empty when fewer than 2 cuts). */
export function slicesOf(n: number, cuts: readonly number[]): number[][] {
  const cs = [...cuts].sort((a, b) => a - b);
  if (cs.length < 2) return [];
  return cs.map((c, i) => {
    const next = cs[(i + 1) % cs.length]!;
    const out: number[] = [];
    for (let w = (c + 1) % n; ; w = (w + 1) % n) {
      out.push(w);
      if (w === next) break;
    }
    return out;
  });
}

export const sliceSum = (wedges: readonly number[], slice: readonly number[]) => slice.reduce((t, w) => t + wedges[w]!, 0);

export function isSolved(p: Pick<Pie, "wedges" | "k">, cuts: readonly number[]): boolean {
  if (cuts.length !== p.k) return false;
  const total = p.wedges.reduce((a, b) => a + b, 0);
  return slicesOf(p.wedges.length, cuts).every((sl) => sliceSum(p.wedges, sl) * p.k === total);
}

/** Every valid set of cuts. */
export function solutions(p: Pick<Pie, "wedges" | "k">): number[][] {
  const n = p.wedges.length;
  const out: number[][] = [];
  const pick = (from: number, chosen: number[]) => {
    if (chosen.length === p.k) {
      if (isSolved(p, chosen)) out.push(chosen.slice());
      return;
    }
    for (let c = from; c < n; c++) pick(c + 1, [...chosen, c]);
  };
  pick(0, []);
  return out;
}

/** Split `total` into `parts` positive numbers, each at most `top`. */
function split(rng: Rng, total: number, parts: number, top: number): number[] | null {
  const out: number[] = [];
  let left = total;
  for (let i = parts; i > 1; i--) {
    const lo = Math.max(1, left - top * (i - 1));
    const hi = Math.min(top, left - (i - 1));
    if (lo > hi) return null;
    const v = rng.int(lo, hi);
    out.push(v);
    left -= v;
  }
  if (left < 1 || left > top) return null;
  out.push(left);
  return out;
}

function makePie(rng: Rng, n: number, k: number, top: number): Pie {
  for (let attempt = 0; attempt < 2000; attempt++) {
    // Slice lengths: as even as possible, with a little shuffle so slices aren't all the same width.
    const lens = Array.from({ length: k }, () => 1);
    for (let i = k; i < n; i++) lens[rng.int(0, k - 1)]!++;
    if (lens.some((l) => l < 2) && n >= 2 * k) continue;
    const maxLen = Math.max(...lens);
    const minLen = Math.min(...lens);
    const share = rng.int(Math.max(maxLen + 2, Math.ceil(minLen * top * 0.45)), Math.max(maxLen + 2, minLen * top - 1));
    const runs: number[] = [];
    let ok = true;
    for (const l of lens) {
      const part = split(rng, share, l, top);
      if (!part) {
        ok = false;
        break;
      }
      runs.push(...part);
    }
    if (!ok) continue;
    const shift = rng.int(0, n - 1);
    const wedges = runs.map((_, i) => runs[(i + shift) % n]!);
    const sols = solutions({ wedges, k });
    if (sols.length === 1) return { wedges, k, share, cuts: sols[0]! };
  }
  // Fallback that is always unique: one big wedge per slice, so equal sums need these exact cuts.
  const wedges = Array.from({ length: n }, (_, i) => (i % Math.ceil(n / k) === 0 ? top : 1));
  const sols = solutions({ wedges, k });
  return { wedges, k, share: wedges.reduce((a, b) => a + b, 0) / k, cuts: sols[0] ?? [] };
}

export function createPies(seed: string, difficulty: DifficultyId = "normal"): Pie[] {
  const rng = createRng(`slices:${seed}:${difficulty}`);
  const plan = PLAN[difficulty];
  return plan.n.map((n, i) => makePie(rng, n, plan.k[i]!, plan.top[i]!));
}

export interface Result extends RoundOutcome {
  solved: boolean;
  base: number;
  speed: number;
  extra: number;
  penalty: number;
  multiplier: number;
}

/** Solved: 200 + 40 per slice, speed up to 220, −10 per extra cut move (max half), × combo. */
export function scorePie(p: Pie, solved: boolean, ms: number, moves: number, streak: number, roundMs = 60_000): Result {
  const base = 200 + 40 * p.k;
  if (!solved) return { solved, base, speed: 0, extra: 0, penalty: 0, multiplier: 1, points: 0, quality: 0 };
  const curve: SpeedCurve = { max: 220, windowMs: roundMs, fastestMs: 4000, power: 1.4 };
  const speed = speedBonus(ms, curve);
  const extra = Math.max(0, moves - p.k);
  const penalty = Math.min(Math.round(base / 2), extra * 10);
  const multiplier = comboMultiplier(streak);
  return { solved, base, speed, extra, penalty, multiplier, points: Math.round((base - penalty + speed) * multiplier), quality: extra === 0 ? 1 : Math.max(0.6, 1 - extra * 0.05) };
}
