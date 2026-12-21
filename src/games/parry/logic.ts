import { lerp } from "@/games/kit/reaction-kit";
import { comboMultiplier } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Parry: blades come at the shield from four sides. Each glows at the edge (wind-up), then flies in at
 * constant speed and lands on the ring at `impactMs`. Press its direction within a window around the impact.
 * Feints fly the same way but pull back before they land. All times are ms from the start, from the seed.
 */

export const DIRS = ["up", "right", "down", "left"] as const;
export type Dir = (typeof DIRS)[number];
export const REAL_STRIKES = 36;

/** Timing windows, ms either side of the impact. */
export const PERFECT_MS = 50;
export const GREAT_MS = 100;
export const GOOD_MS = 165;
/** A press up to this long before the window still counts against the coming blade ("too early"). */
export const EARLY_MS = 340;
/** Any two impacts (real or feint) are at least this far apart. */
export const MIN_GAP_MS = 230;

export interface Strike {
  index: number;
  dir: Dir;
  /** appears at the edge and starts its wind-up */
  spawnMs: number;
  windupMs: number;
  travelMs: number;
  /** spawn + windup + travel: when it would land */
  impactMs: number;
  feint: boolean;
  /** feints: when they stop and pull back (always well before the impact) */
  retreatMs: number;
}

export const launchOf = (s: Strike) => s.spawnMs + s.windupMs;

/** Feints pull back at least this long before they would have landed. */
export const FEINT_LEAD_MS = 210;

export function createStrikes(seed: string): Strike[] {
  const rng = createRng(`parry:${seed}`);
  const out: Strike[] = [];
  const lastImpact: Record<Dir, number> = { up: -1e9, right: -1e9, down: -1e9, left: -1e9 };
  let impact = 2400;
  let real = 0;
  let prevDir: Dir | null = null;
  while (real < REAL_STRIKES) {
    const p = real / REAL_STRIKES;
    const travelMs = Math.round(lerp(950, 540, p) * rng.range(0.85, 1.15));
    const windupMs = Math.round(lerp(650, 380, p));
    // Two at once later on: a second blade from another side, landing shortly after.
    const double = p > 0.35 && real < REAL_STRIKES - 1 && rng.next() < lerp(0.2, 0.45, p);
    const feint = real > 3 && !double && rng.next() < 0.17;
    const group: { dir: Dir; impact: number; feint: boolean; travel: number }[] = [];
    // A side is free when its last blade has landed before the new one appears there.
    const freeDirs = (at: number, travel: number, avoid: Dir[]) => DIRS.filter((d) => !avoid.includes(d) && lastImpact[d] + 120 < at - travel - windupMs);
    let first = freeDirs(impact, travelMs, prevDir && rng.next() < 0.7 ? [prevDir] : []);
    if (first.length === 0) first = freeDirs(impact, travelMs, []);
    if (first.length === 0) {
      impact += 80;
      continue;
    }
    const d1 = rng.pick(first);
    group.push({ dir: d1, impact, feint, travel: travelMs });
    if (double) {
      const at = impact + Math.round(rng.range(MIN_GAP_MS, MIN_GAP_MS + 140));
      const travel = Math.round(travelMs * rng.range(0.8, 1.2));
      const second = freeDirs(at, travel, [d1]);
      if (second.length) group.push({ dir: rng.pick(second), impact: at, feint: false, travel });
    }
    for (const g of group) {
      const spawnMs = g.impact - g.travel - windupMs;
      const retreatMs = g.impact - Math.max(FEINT_LEAD_MS, Math.round(g.travel * 0.3));
      out.push({ index: out.length, dir: g.dir, spawnMs, windupMs, travelMs: g.travel, impactMs: g.impact, feint: g.feint, retreatMs });
      lastImpact[g.dir] = g.impact;
      if (!g.feint) real++;
    }
    prevDir = group[group.length - 1]!.dir;
    const lastImp = group[group.length - 1]!.impact;
    impact = lastImp + Math.max(MIN_GAP_MS, Math.round(lerp(1050, 520, p) * rng.range(0.8, 1.25)));
  }
  return out.sort((a, b) => a.impactMs - b.impactMs).map((s, index) => ({ ...s, index }));
}

export type Grade = "perfect" | "great" | "good" | "early" | "late" | "feinted" | "whiff";

export interface Block extends RoundOutcome {
  grade: Grade;
  /** press time minus impact (negative = early); null when nothing was pressed */
  offMs: number | null;
  base: number;
  mult: number;
}

export function gradeOf(offMs: number): Grade {
  const a = Math.abs(offMs);
  if (a <= PERFECT_MS) return "perfect";
  if (a <= GREAT_MS) return "great";
  if (a <= GOOD_MS) return "good";
  return offMs < 0 ? "early" : "late";
}

const BASES: Partial<Record<Grade, number>> = { perfect: 100, great: 70, good: 40 };

/** Score one blade (or a wasted press). `streak` is the combo before it. */
export function scoreBlock(grade: Grade, offMs: number | null, streak: number): Block {
  const base = BASES[grade] ?? 0;
  if (!base) return { grade, offMs, base: 0, mult: 1, points: 0, quality: 0 };
  const mult = comboMultiplier(streak);
  return { grade, offMs, base, mult, points: Math.round(base * mult), quality: base / 100 };
}

/** Is this result one that keeps the combo going? */
export const kept = (b: Block) => b.base > 0;

/** Distance of a blade from the centre, 1 at the edge and 0 on the shield ring, at time `t` (ms from start). */
export function reachAt(s: Strike, t: number): number {
  if (t <= launchOf(s)) return 1;
  if (s.feint && t >= s.retreatMs) {
    const stop = 1 - (s.retreatMs - launchOf(s)) / s.travelMs;
    return Math.min(1, stop + ((t - s.retreatMs) / 260) * (1 - stop));
  }
  return Math.max(0, 1 - (t - launchOf(s)) / s.travelMs);
}
