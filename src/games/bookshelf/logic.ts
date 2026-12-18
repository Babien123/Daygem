import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import { CREATORS, type Field, PAIRS } from "./data";

/**
 * Bookshelf: two creators, one shelf each. Works slide in one at a time; put each on the right shelf.
 * Shelves start easy (Austen or Dickens?) and end with the classic mix-ups (Monet or Manet?).
 */

export const SHELVES = 6;
export const PER_SHELF = 5;
export const WORK_MS = 5000;
export const FULL_SHELF = 100;
const PLAN: (1 | 2 | 3)[] = [1, 1, 2, 2, 3, 3];
const SPEED: SpeedCurve = { max: 60, windowMs: WORK_MS, fastestMs: 450, power: 1.5 };

export type Side = "left" | "right";
export interface Work {
  title: string;
  side: Side;
}
export interface Shelf {
  index: number;
  tier: 1 | 2 | 3;
  field: Field;
  left: string;
  right: string;
  works: Work[];
}

const byName = new Map(CREATORS.map((c) => [c.name, c]));

export function createShelves(seed: string): Shelf[] {
  const rng = createRng(`bookshelf:${seed}`);
  const usedCreators = new Set<string>();
  const usedFields: Field[] = [];
  return PLAN.map((tier, index) => {
    const ofTier = PAIRS.filter((p) => p[2] === tier);
    const fresh = ofTier.filter(([a, b]) => !usedCreators.has(a) && !usedCreators.has(b));
    // Prefer a field we haven't just had, so a day mixes books, art, music, film and plays.
    const varied = fresh.filter(([a]) => !usedFields.slice(-2).includes(byName.get(a)!.field));
    const [a, b] = rng.pick(varied.length ? varied : fresh.length ? fresh : ofTier);
    usedCreators.add(a);
    usedCreators.add(b);
    const [left, right] = rng.next() < 0.5 ? [a, b] : [b, a];
    const field = byName.get(left)!.field;
    usedFields.push(field);
    const nLeft = rng.next() < 0.5 ? 2 : 3;
    const pickWorks = (name: string, n: number, side: Side): Work[] =>
      rng
        .shuffle(byName.get(name)!.works)
        .slice(0, n)
        .map((title) => ({ title, side }));
    const works = rng.shuffle([...pickWorks(left, nLeft, "left"), ...pickWorks(right, PER_SHELF - nLeft, "right")]);
    return { index, tier, field, left, right, works };
  });
}

export interface Answer extends RoundOutcome {
  shelf: number;
  picked: Side | null;
  right: boolean;
  speed: number;
  multiplier: number;
}

export function scoreWork(shelf: number, w: Work, picked: Side | null, ms: number, streak: number): Answer {
  const right = picked === w.side;
  if (!right) return { shelf, picked, right, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { shelf, picked, right, speed, multiplier, points: Math.round((100 + speed) * multiplier), quality: 0.6 + (0.4 * speed) / SPEED.max };
}

/** Full-shelf bonus once a shelf's works are all placed. */
export function shelfBonus(answers: readonly Answer[], shelf: number): number {
  const mine = answers.filter((a) => a.shelf === shelf);
  return mine.length === PER_SHELF && mine.every((a) => a.right) ? FULL_SHELF : 0;
}
