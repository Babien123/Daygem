import { comboMultiplier } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";

/*
 * Sweet Spot: a needle sweeps back and forth across a bar. Stop it inside the
 * green zone. The zone narrows and the needle speeds up every round.
 * Positions are in percent of the bar (0..100).
 */

export const ROUNDS = 10;
export const TIMEOUT_MS = 6000;

export interface Round {
  /** zone centre, % */
  center: number;
  /** zone width, % */
  width: number;
  /** sweeps (one end to the other) per second */
  speed: number;
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`sweetspot:${seed}`);
  return Array.from({ length: ROUNDS }, (_, i) => {
    const width = Math.max(6, 22 - i * 1.75);
    const speed = 0.85 + i * 0.13;
    const center = rng.range(width / 2 + 6, 94 - width / 2);
    return { center, width, speed };
  });
}

/** Needle position after `ms`: starts at 0, runs to 100, bounces back, and so on. */
export function needleAt(ms: number, speed: number): number {
  const sweeps = (ms / 1000) * speed;
  const phase = sweeps % 2;
  return (phase <= 1 ? phase : 2 - phase) * 100;
}

export interface Stop {
  pos: number | null;
  off: number | null;
  hit: boolean;
  perfect: boolean;
  base: number;
  mult: number;
  points: number;
  quality: number;
}

/** Inside the zone: 60 at the edge rising to 200 at the centre. Within 1% of centre is perfect: 300. */
export function scoreStop(r: Round, pos: number | null, streak: number): Stop {
  if (pos === null) return { pos, off: null, hit: false, perfect: false, base: 0, mult: 1, points: 0, quality: 0 };
  const off = Math.abs(pos - r.center);
  const half = r.width / 2;
  if (off > half) return { pos, off, hit: false, perfect: false, base: 0, mult: 1, points: 0, quality: 0 };
  const perfect = off <= 1;
  const base = perfect ? 300 : Math.round(60 + 140 * (1 - off / half) ** 1.5);
  const mult = comboMultiplier(streak);
  return { pos, off, hit: true, perfect, base, mult, points: Math.round(base * mult), quality: perfect ? 1 : 0.4 + 0.6 * (1 - off / half) };
}
