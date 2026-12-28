import { comboMultiplier, type SpeedCurve, speedBonus } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import { area, type Poly, type Pt, split } from "./geometry";
import { outlineOf, SHAPES } from "./shapes";

/**
 * Bisect: one straight cut through a shape. Make the pieces exactly the size asked for.
 * Shapes are everyday objects (guitar, piano, car ...), picked, mirrored and tilted by the seed.
 */

export const ROUNDS = 6;
export const ROUND_MS = 20_000;
/** Share the smaller piece should have, per round. */
export const TARGETS = [1 / 2, 1 / 2, 1 / 2, 1 / 2, 1 / 3, 1 / 3] as const;
/** Shortest drawn line that counts as a cut, in board units. */
export const MIN_LINE = 4;

export interface Round {
  index: number;
  shape: Pt[];
  target: number;
  /** What the shape is, e.g. "Guitar". */
  name: string;
  /** The same mirroring, tilt and size as an SVG transform, so the drawing on the shape follows it (Things.tsx). */
  place: string;
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`bisect2:${seed}`);
  const order = rng.shuffle(SHAPES);
  return TARGETS.map((target, index) => {
    const def = order[index % order.length]!;
    const mirror = rng.next() < 0.5 ? -1 : 1;
    // A light tilt keeps the object recognisable while killing "just cut at the middle of the box".
    const turn = rng.range(-0.35, 0.35);
    const pts = outlineOf(def).map(([x, y]) => {
      const mx = (x - 50) * mirror;
      const my = y - 50;
      return [mx * Math.cos(turn) - my * Math.sin(turn), mx * Math.sin(turn) + my * Math.cos(turn)] as [number, number];
    });
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const scale = 76 / Math.max(maxX - minX, maxY - minY);
    const ox = 50 - ((minX + maxX) / 2) * scale;
    const oy = 50 - ((minY + maxY) / 2) * scale;
    const shape = pts.map(([x, y]) => [round2(x * scale + ox), round2(y * scale + oy)] as Pt);
    const place = `translate(${round2(ox)} ${round2(oy)}) scale(${scale.toFixed(4)}) rotate(${((turn * 180) / Math.PI).toFixed(3)}) scale(${mirror} 1) translate(-50 -50)`;
    return { index, shape, target, name: def.name, place };
  });
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** The smaller piece's share of the area for a cut, 0..0.5. 0 if the line misses. */
export function smallerShare(shape: Poly, p: Pt, q: Pt): number {
  if (Math.hypot(q[0] - p[0], q[1] - p[1]) < MIN_LINE) return 0;
  const { leftShare } = split(shape, p, q);
  return Math.min(leftShare, 1 - leftShare);
}

export function cuts(shape: Poly, p: Pt, q: Pt): boolean {
  return smallerShare(shape, p, q) > 0.002;
}

/*
 * Scoring:
 *   accuracy  up to 500. Within 1 point of the target keeps ~86%, 5 points off keeps ~40%, 15 off scores 0.
 *   speed     up to 300 x accuracy, so rushing a bad cut pays nothing
 *   combo     x1.0 .. x1.5 for consecutive cuts within 2 points
 */
export const ACCURACY_MAX = 500;
export const SPEED: SpeedCurve = { max: 300, windowMs: ROUND_MS, fastestMs: 2500, power: 2 };
const ERR_ZERO = 15;
export const COMBO_ERR = 2;

export interface Answer extends RoundOutcome {
  /** Smaller piece share in percent, null if no cut. */
  share: number | null;
  /** Percentage points off target. */
  err: number;
  accuracy: number;
  accuracyPoints: number;
  speedPoints: number;
  multiplier: number;
  close: boolean;
}

export function accuracyOf(errPoints: number): number {
  return Math.max(0, 1 - errPoints / ERR_ZERO) ** 2.2;
}

export function scoreCut(round: Round, cut: [Pt, Pt] | null, elapsedMs: number, streak = 0): Answer {
  if (!cut || !cuts(round.shape, cut[0], cut[1])) {
    return { share: cut ? 0 : null, err: round.target * 100, quality: 0, points: 0, accuracy: 0, accuracyPoints: 0, speedPoints: 0, multiplier: 1, close: false };
  }
  const share = smallerShare(round.shape, cut[0], cut[1]) * 100;
  const err = Math.abs(share - round.target * 100);
  const accuracy = accuracyOf(err);
  const accuracyPoints = Math.round(ACCURACY_MAX * accuracy);
  const speedPoints = Math.round(speedBonus(elapsedMs, SPEED) * accuracy);
  const close = err <= COMBO_ERR;
  const multiplier = close ? comboMultiplier(streak) : 1;
  return {
    share,
    err,
    quality: accuracy,
    points: Math.round((accuracyPoints + speedPoints) * multiplier),
    accuracy,
    accuracyPoints,
    speedPoints,
    multiplier,
    close,
  };
}

export const shapeArea = area;
