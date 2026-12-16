import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import { type Event, EVENTS } from "./data";

/** Earlier: two events, tap the one that happened first. The gap in years shrinks every round. */

export const ROUNDS = 10;
export const ROUND_MS = 10_000;
const SPEED: SpeedCurve = { max: 150, windowMs: ROUND_MS, fastestMs: 900, power: 1.5 };
/** Allowed year gap per round, [min, max]. Starts with centuries, ends with a few years. */
export const GAPS: [number, number][] = [
  [250, 3000], [150, 600], [90, 300], [50, 150], [30, 80], [18, 45], [10, 25], [6, 14], [3, 8], [1, 5],
];

export interface Round {
  index: number;
  /** Left and right as shown. */
  pair: [Event, Event];
  /** 0 or 1: which side came first. */
  first: 0 | 1;
  gap: number;
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`earlier:${seed}`);
  const used = new Set<string>();
  return GAPS.map(([lo, hi], index) => {
    const pairs: [Event, Event][] = [];
    for (const a of EVENTS)
      for (const b of EVENTS) {
        const g = b.year - a.year;
        if (g >= lo && g <= hi && !used.has(a.text) && !used.has(b.text)) pairs.push([a, b]);
      }
    const [a, b] = rng.pick(pairs);
    used.add(a.text);
    used.add(b.text);
    const swap = rng.next() < 0.5;
    return { index, pair: swap ? [b, a] : [a, b], first: swap ? 1 : 0, gap: b.year - a.year };
  });
}

export interface Answer extends RoundOutcome {
  picked: 0 | 1 | null;
  right: boolean;
  speed: number;
  multiplier: number;
}

export function scoreAnswer(r: Round, picked: 0 | 1 | null, ms: number, streak: number): Answer {
  const right = picked === r.first;
  if (!right) return { picked, right, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { picked, right, speed, multiplier, points: Math.round((100 + speed) * multiplier), quality: 0.5 + speed / SPEED.max / 2 };
}
