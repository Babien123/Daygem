import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Swarm: a swarm of lights flies past for a couple of seconds. How many were there?
 * No time to count: estimate. Scored on how close the ratio is.
 */

export const ROUNDS = 6;
export const SHOW_MS = 2200;
export const MIN_GUESS = 5;
export const MAX_GUESS = 1000;

export interface Dot {
  x: number;
  y: number;
  r: number;
  /** drift, in % of the field, over the show */
  dx: number;
  dy: number;
  delay: number;
}

export interface SwarmRound {
  index: number;
  count: number;
  dots: Dot[];
  /** clustered swarms are harder: dots bunch into a few groups */
  clustered: boolean;
}

/** Counts spread from small to large on a log scale, in seeded order. */
export function createRounds(seed: string): SwarmRound[] {
  const rng = createRng(`swarm:${seed}`);
  const bands: [number, number][] = [[18, 40], [45, 90], [90, 160], [160, 260], [260, 420], [420, 650]];
  return rng.shuffle(bands).map(([lo, hi], index) => {
    const count = rng.int(lo, hi);
    const clustered = rng.next() < 0.4;
    const centres = Array.from({ length: rng.int(3, 5) }, () => ({ x: rng.range(18, 82), y: rng.range(18, 82) }));
    const r = Math.max(0.55, Math.min(1.6, 9 / Math.sqrt(count)));
    const dots = Array.from({ length: count }, () => {
      let x: number;
      let y: number;
      if (clustered) {
        const c = rng.pick(centres);
        const a = rng.range(0, Math.PI * 2);
        const d = Math.abs(rng.range(0, 1) + rng.range(0, 1) - 1) * 22;
        x = c.x + Math.cos(a) * d;
        y = c.y + Math.sin(a) * d;
      } else {
        x = rng.range(4, 96);
        y = rng.range(4, 96);
      }
      return { x: Math.max(2, Math.min(98, x)), y: Math.max(2, Math.min(98, y)), r: r * rng.range(0.75, 1.25), dx: rng.range(-4, 4), dy: rng.range(-4, 4), delay: rng.range(0, 260) };
    });
    return { index, count, dots, clustered };
  });
}

export interface Guess extends RoundOutcome {
  guess: number;
  /** signed relative error, e.g. -0.2 = 20% under */
  off: number;
}

/** 1000 within 5%, falling to 0 at double or half. */
export function scoreGuess(guess: number, truth: number): Guess {
  const off = guess / truth - 1;
  const ratio = Math.abs(Math.log(guess / truth));
  const points = Math.abs(off) <= 0.05 ? 1000 : Math.round(1000 * Math.max(0, 1 - ratio / Math.log(2)) ** 1.6);
  return { guess, off, points, quality: points / 1000 };
}

/** Slider position 0..1 to a guess, on a log scale. */
export const guessAt = (t: number) => Math.round(Math.exp(Math.log(MIN_GUESS) + t * (Math.log(MAX_GUESS) - Math.log(MIN_GUESS))));
export const posOf = (g: number) => (Math.log(g) - Math.log(MIN_GUESS)) / (Math.log(MAX_GUESS) - Math.log(MIN_GUESS));
