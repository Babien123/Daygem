import type { RoundOutcome } from "@/platform/types";
import { comboMultiplier, speedBonus, type SpeedCurve } from "./scoring";

/*
 * Shared scoring for the estimation games added in the second wave (Pour, Midway, Eclipse,
 * Blend, Yardstick), so they all feel the same:
 *   accuracy  up to `max` (200) for an error at or under `perfect`, falling to 0 at `zero`
 *   speed     a small bonus for answering fast, scaled by how accurate you were
 *   combo     x1.1 ... x1.5 while you stay "close" or better
 */

export type Tier = "perfect" | "great" | "good" | "off" | "miss";

export interface AccuracyCurve {
  /** Errors at or under this are a bullseye. */
  perfect: number;
  /** Errors at or over this score nothing. */
  zero: number;
  /** Steepness of the fall-off, default 1.4. */
  power?: number;
  /** Points for a bullseye, default 200. */
  max?: number;
}

export interface Judged extends RoundOutcome {
  /** Absolute error, in the game's own unit. */
  error: number;
  tier: Tier;
  accuracy: number;
  speed: number;
  multiplier: number;
  /** Whether this round kept the combo going. */
  kept: boolean;
}

export const TIER_LABEL: Record<Tier, string> = {
  perfect: "Bullseye",
  great: "Great",
  good: "Close",
  off: "Off",
  miss: "Way off",
};

export function judge(error: number, curve: AccuracyCurve, opts: { streak: number; ms?: number; speed?: SpeedCurve } = { streak: 0 }): Judged {
  const e = Number.isFinite(error) ? Math.abs(error) : curve.zero;
  const max = curve.max ?? 200;
  const t = e <= curve.perfect ? 1 : e >= curve.zero ? 0 : (1 - (e - curve.perfect) / (curve.zero - curve.perfect)) ** (curve.power ?? 1.4);
  const accuracy = Math.round(max * t);
  const tier: Tier = e <= curve.perfect ? "perfect" : t >= 0.62 ? "great" : t >= 0.3 ? "good" : t > 0 ? "off" : "miss";
  const kept = tier === "perfect" || tier === "great" || tier === "good";
  const speed = kept && opts.speed && opts.ms !== undefined ? Math.round(speedBonus(opts.ms, opts.speed) * t) : 0;
  const multiplier = kept ? comboMultiplier(opts.streak) : 1;
  const points = Math.round((accuracy + speed) * multiplier);
  return { error: e, tier, accuracy, speed, multiplier, kept, points, quality: Math.round(t * 100) / 100 };
}

/** PointsLine parts for a judged round. */
export function judgedParts(j: Judged): string[] {
  return j.speed > 0 ? [`${j.accuracy} accuracy`, `${j.speed} speed`] : [`${j.accuracy} accuracy`];
}
