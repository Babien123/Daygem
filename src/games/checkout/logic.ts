import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Checkout: darts arithmetic. A score is left on the board; finish it in three darts or fewer,
 * and the last dart must be a double (the bullseye counts as double 25). Every dart lands exactly
 * where you tap, so it is all sums. Each target is checked to have a checkout, and the fewest
 * darts it can be done in is known, for a bonus.
 */

export type Ring = "S" | "D" | "T";
export interface Dart {
  ring: Ring;
  /** 1..20, or 25 for the bull (S25 = outer bull, D25 = bullseye). */
  n: number;
}

export const dartValue = (d: Dart) => d.n * (d.ring === "T" ? 3 : d.ring === "D" ? 2 : 1);
export const isDouble = (d: Dart) => d.ring === "D";
export const dartLabel = (d: Dart) => (d.n === 25 ? (d.ring === "D" ? "Bull" : "25") : `${d.ring === "S" ? "" : d.ring}${d.n}`);

/** Every dart you can throw. */
export const ALL_DARTS: Dart[] = [
  ...Array.from({ length: 20 }, (_, i) => (["S", "D", "T"] as Ring[]).map((ring) => ({ ring, n: i + 1 }))).flat(),
  { ring: "S", n: 25 },
  { ring: "D", n: 25 },
];
const SINGLE_VALUES = new Set(ALL_DARTS.map(dartValue));
const DOUBLE_VALUES = new Set(ALL_DARTS.filter(isDouble).map(dartValue));

/** Fewest darts that finish `r` on a double, or 0 when it can't be done in three. */
export function minDarts(r: number): number {
  if (DOUBLE_VALUES.has(r)) return 1;
  for (const d of DOUBLE_VALUES) if (SINGLE_VALUES.has(r - d)) return 2;
  for (const d of DOUBLE_VALUES) for (const a of SINGLE_VALUES) if (SINGLE_VALUES.has(r - d - a)) return 3;
  return 0;
}

/** One checkout with the fewest darts (for the reveal after a timeout). */
export function bestCheckout(r: number): Dart[] {
  const doubles = ALL_DARTS.filter(isDouble).sort((a, b) => dartValue(b) - dartValue(a));
  const others = ALL_DARTS.slice().sort((a, b) => dartValue(b) - dartValue(a));
  for (const d of doubles) if (dartValue(d) === r) return [d];
  for (const d of doubles) for (const a of others) if (dartValue(a) + dartValue(d) === r) return [a, d];
  for (const d of doubles) for (const a of others) for (const b of others) if (dartValue(a) + dartValue(b) + dartValue(d) === r) return [a, b, d];
  return [];
}

export type ThrowOutcome = "ok" | "checkout" | "bust" | "spent";

/** What a dart does to the visit: carry on, finish, or bust (below zero, left on 1, or zero without a double). */
export function throwDart(left: number, dart: Dart, dartsThrown: number): { left: number; outcome: ThrowOutcome } {
  const after = left - dartValue(dart);
  if (after === 0 && isDouble(dart)) return { left: 0, outcome: "checkout" };
  if (after <= 1) return { left: after, outcome: "bust" };
  if (dartsThrown + 1 >= 3) return { left: after, outcome: "spent" };
  return { left: after, outcome: "ok" };
}

export const CHECKOUTS = 6;
const PLAN: Record<DifficultyId, { ranges: [number, number][]; ms: number }> = {
  easy: { ranges: [[6, 24], [20, 40], [30, 50], [41, 60], [50, 80], [61, 100]], ms: 45_000 },
  normal: { ranges: [[21, 40], [36, 60], [51, 80], [71, 100], [91, 130], [121, 170]], ms: 40_000 },
  hard: { ranges: [[51, 80], [71, 100], [91, 120], [111, 140], [131, 160], [151, 170]], ms: 35_000 },
};
export const checkoutMs = (d: DifficultyId) => PLAN[d].ms;

export interface Target {
  start: number;
  min: number;
}

export function createCheckouts(seed: string, difficulty: DifficultyId = "normal"): Target[] {
  const rng = createRng(`checkout:${seed}:${difficulty}`);
  const out: Target[] = [];
  for (const [lo, hi] of PLAN[difficulty].ranges) {
    for (let t = 0; ; t++) {
      const n = rng.int(lo, hi);
      const min = minDarts(n);
      // One-dart finishes are dull past the first target; never repeat a target.
      if (min === 0 || out.some((o) => o.start === n)) continue;
      if (min === 1 && out.length > 0 && t < 30) continue;
      out.push({ start: n, min });
      break;
    }
  }
  return out;
}

export interface Result extends RoundOutcome {
  solved: boolean;
  darts: number;
  min: number;
  busts: number;
  base: number;
  speed: number;
  fewest: number;
  penalty: number;
  multiplier: number;
}

/** Solved: 150 + 1 per point checked out, +100 for the fewest darts, speed up to 150, −40 per bust, × combo. */
export function scoreCheckout(t: Target, solved: boolean, ms: number, darts: number, busts: number, streak: number, roundMs = 40_000): Result {
  const base = 150 + t.start;
  if (!solved) return { solved, darts, min: t.min, busts, base, speed: 0, fewest: 0, penalty: 0, multiplier: 1, points: 0, quality: 0 };
  const curve: SpeedCurve = { max: 150, windowMs: roundMs, fastestMs: 3000, power: 1.3 };
  const speed = speedBonus(ms, curve);
  const fewest = darts <= t.min ? 100 : 0;
  const penalty = Math.min(base, busts * 40);
  const multiplier = comboMultiplier(streak);
  const points = Math.round((base + fewest + speed - penalty) * multiplier);
  const quality = busts === 0 ? (fewest ? 1 : 0.85) : Math.max(0.5, 0.8 - busts * 0.1);
  return { solved, darts, min: t.min, busts, base, speed, fewest, penalty, multiplier, points, quality };
}
