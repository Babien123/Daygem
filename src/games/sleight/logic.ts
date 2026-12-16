import { comboMultiplier, type SpeedCurve, speedBonus } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Sleight: one tile hides the gem. The tiles flip and trade places. Where did it go?
 * Every shuffle is generated from the seed, so everyone sees the same moves.
 */

export const ROUNDS = 6;
/** Time to answer once the tiles stop moving. */
export const ANSWER_MS = 5000;

/** One step of a shuffle: one or two pairs of slots trading places at the same time. */
export type Step = [number, number][];

export interface Round {
  index: number;
  tiles: number;
  /** Slot the gem starts in. */
  start: number;
  steps: Step[];
  /** Duration of one swap, ms. */
  swapMs: number;
  /** How long the gem is shown before the tiles flip. */
  showMs: number;
  /** Slot the gem ends in. */
  answer: number;
}

// Tuned after playtesting: the first version was far too hard. Calm start, gentle climb.
const LEVELS = [
  { tiles: 4, steps: 3, swapMs: 720, doubles: 0 },
  { tiles: 4, steps: 4, swapMs: 640, doubles: 0 },
  { tiles: 5, steps: 5, swapMs: 580, doubles: 0 },
  { tiles: 5, steps: 6, swapMs: 520, doubles: 0.2 },
  { tiles: 5, steps: 7, swapMs: 480, doubles: 0.3 },
  { tiles: 5, steps: 8, swapMs: 440, doubles: 0.35 },
] as const;

/** Where the gem is after applying `steps` from `start`. */
export function track(start: number, steps: readonly Step[]): number {
  let at = start;
  for (const step of steps) {
    for (const [a, b] of step) {
      if (at === a) at = b;
      else if (at === b) at = a;
    }
  }
  return at;
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`sleight:${seed}`);
  return LEVELS.map((level, index) => {
    const start = rng.int(0, level.tiles - 1);
    const steps: Step[] = [];
    let at = start;
    let prev = "";
    while (steps.length < level.steps) {
      // The gem's tile moves in about 60% of steps, so watching it pays but you can't relax on decoys.
      const withGem = rng.next() < 0.6;
      const others = Array.from({ length: level.tiles }, (_, i) => i).filter((i) => i !== at);
      let first: [number, number];
      if (withGem) first = [at, rng.pick(others)];
      else {
        const [a, b] = rng.shuffle(others);
        first = [a!, b!];
      }
      const step: Step = [first];
      if (rng.next() < level.doubles) {
        const free = Array.from({ length: level.tiles }, (_, i) => i).filter((i) => !first.includes(i));
        if (free.length >= 2) {
          const [c, d] = rng.shuffle(free);
          step.push([c!, d!]);
        }
      }
      const norm = step
        .map(([a, b]) => [Math.min(a, b), Math.max(a, b)].join("-"))
        .sort()
        .join("|");
      // The same swap twice in a row just undoes itself, which reads as a glitch.
      if (norm === prev) continue;
      prev = norm;
      steps.push(step);
      at = track(at, [step]);
    }
    return {
      index,
      tiles: level.tiles,
      start,
      steps,
      swapMs: level.swapMs,
      showMs: index === 0 ? 1600 : 1200,
      answer: at,
    };
  });
}

/*
 * Scoring:
 *   base   100 for the right tile
 *   speed  up to 500, measured from when the tiles stop. Steep: about a second is what pays.
 *   combo  x1.0 .. x1.5 for consecutive right answers
 */
export const BASE_POINTS = 100;
export const SPEED: SpeedCurve = { max: 500, windowMs: 3000, fastestMs: 250, power: 3 };

export interface Answer extends RoundOutcome {
  pick: number | null;
  correct: boolean;
  base: number;
  bonus: number;
  multiplier: number;
}

export function scoreAnswer(round: Round, pick: number | null, msAfterStop: number, streak = 0): Answer {
  if (pick === null || pick !== round.answer) return { pick, correct: false, quality: 0, points: 0, base: 0, bonus: 0, multiplier: 1 };
  const bonus = speedBonus(msAfterStop, SPEED);
  const multiplier = comboMultiplier(streak);
  return {
    pick,
    correct: true,
    quality: 0.25 + 0.75 * (bonus / SPEED.max),
    points: Math.round((BASE_POINTS + bonus) * multiplier),
    base: BASE_POINTS,
    bonus,
    multiplier,
  };
}

/** Total time the shuffle takes, ms. A small pause separates steps so each one reads. */
export const STEP_PAUSE_MS = 140;
export const shuffleMs = (r: Round) => r.steps.length * (r.swapMs + STEP_PAUSE_MS);
