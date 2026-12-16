import { COUNTRIES, type Country } from "@/games/landmass/logic";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * True Scale: one country is drawn at true scale. Resize the other until it matches,
 * then see its real outline on top and how far off you were.
 */

export const ROUNDS = 5;
export const ROUND_MS = 25_000;

export interface Round {
  index: number;
  /** Shown at true scale. */
  ref: Country;
  /** The one you resize. */
  target: Country;
  /** Linear scale range offered, relative to the true size (1 = correct). */
  min: number;
  max: number;
  /** Where the target starts, relative to the true size. */
  start: number;
}

/** Recognisable references the size of a big European country or more. */
const REF_MIN_AREA = 240_000;

export function createRounds(seed: string): Round[] {
  const rng = createRng(`truescale:${seed}`);
  const refs = COUNTRIES.filter((c) => c.area >= REF_MIN_AREA);
  const used = new Set<string>();
  const rounds: Round[] = [];
  while (rounds.length < ROUNDS) {
    const ref = rng.pick(refs);
    const target = rng.pick(COUNTRIES);
    if (ref === target || used.has(ref.name) || used.has(target.name)) continue;
    const ratio = target.area / ref.area;
    // Not trivially equal, not so different that one is a speck.
    if (ratio < 0.08 || ratio > 6 || Math.abs(Math.log(ratio)) < Math.log(1.25)) continue;
    used.add(ref.name);
    used.add(target.name);
    // The answer sits somewhere different on the slider every round.
    const min = rng.range(0.3, 0.6);
    const max = rng.range(1.7, 2.8);
    let start = Math.exp(rng.range(Math.log(min), Math.log(max)));
    if (Math.abs(Math.log(start)) < Math.log(1.3)) start = start < 1 ? min * 1.1 : max * 0.9;
    rounds.push({ index: rounds.length, ref, target, min, max, start });
  }
  return rounds;
}

/** Area error of a guess, as a signed fraction: -0.12 means 12% too small. */
export const areaError = (scale: number) => scale * scale - 1;

/*
 * Scoring: accuracy only, on area.
 *   within 3%  1000
 *   10% off    ~820,   25% off ~480,   50% off ~90,   60%+ off 0
 */
export const MAX_POINTS = 1000;
export const PERFECT = 0.03;

export interface Answer extends RoundOutcome {
  scale: number;
  err: number;
}

export function scoreScale(scale: number | null): Answer {
  if (scale === null) return { scale: 0, err: -1, points: 0, quality: 0 };
  const err = areaError(scale);
  const off = Math.max(0, Math.abs(err) - PERFECT);
  const quality = Math.max(0, 1 - off / 0.6) ** 1.6;
  return { scale, err, points: Math.round(MAX_POINTS * quality), quality };
}

export function verdict(err: number): string {
  const pct = Math.round(Math.abs(err) * 100);
  if (Math.abs(err) <= PERFECT) return "Spot on";
  return `${pct}% too ${err < 0 ? "small" : "big"}`;
}

/** Largest distance from the centroid, km. */
export const extentKm = (c: Country) => Math.max(...c.box.map(Math.abs)) * c.unit;
