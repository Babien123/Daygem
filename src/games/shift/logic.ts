import { speedBonus } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";

/*
 * Shift: study a scene of shapes, it blinks, and one thing has changed.
 * Tap what changed: a new colour, a new shape, a move, or something new.
 * Scenes sit on a 6 x 4 grid of slots.
 */

export const ROUNDS = 8;
export const COLS = 6;
export const ROWS = 4;
export const SHAPES = ["circle", "square", "triangle", "diamond", "ring", "cross"] as const;
export type Shape = (typeof SHAPES)[number];
export const COLORS = ["#e5675f", "#f0c866", "#4fbf8b", "#6fa8f2", "#b9a7f5", "#f2a0b4"];
export type Change = "colour" | "shape" | "move" | "new";

export interface Item {
  id: number;
  slot: number;
  shape: Shape;
  color: number;
}
export interface Scene {
  before: Item[];
  after: Item[];
  change: Change;
  /** id of the changed (or new) item in `after` */
  target: number;
  studyMs: number;
}

export function createScenes(seed: string): Scene[] {
  const rng = createRng(`shift:${seed}`);
  const changes = rng.shuffle<Change>(["colour", "shape", "move", "new", "colour", "shape", "move", "new"]);
  return changes.map((change, i) => {
    const count = 5 + Math.floor(i * 0.75);
    const slots = rng.shuffle([...Array(COLS * ROWS).keys()]);
    const before: Item[] = Array.from({ length: count }, (_, k) => ({ id: k, slot: slots[k]!, shape: rng.pick(SHAPES), color: rng.int(0, COLORS.length - 1) }));
    const after = before.map((x) => ({ ...x }));
    const free = slots.slice(count);
    let target: number;
    if (change === "new") {
      target = count;
      after.push({ id: count, slot: free[0]!, shape: rng.pick(SHAPES), color: rng.int(0, COLORS.length - 1) });
    } else {
      const it = after[rng.int(0, count - 1)]!;
      target = it.id;
      if (change === "colour") it.color = rng.pick([...COLORS.keys()].filter((c) => c !== it.color));
      if (change === "shape") it.shape = rng.pick(SHAPES.filter((x) => x !== it.shape));
      if (change === "move") it.slot = free[0]!;
    }
    return { before, after, change, target, studyMs: Math.max(2000, 3400 - i * 180) };
  });
}

export interface Answer {
  right: boolean;
  points: number;
  speed: number;
  quality: number;
}

export const SPEED = { max: 100, windowMs: 7000, fastestMs: 600, power: 1.4 };

/** 150 for spotting it plus up to 100 for speed; busier scenes add 10 per item over five. */
export function scoreAnswer(right: boolean, ms: number, items: number): Answer {
  if (!right) return { right, points: 0, speed: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  return { right, speed, points: 150 + speed + (items - 5) * 10, quality: 0.5 + speed / 200 };
}
