import { comboMultiplier, speedBonus } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";

/*
 * Odd Tile: a grid of identical symbols, except one. Find it. The grid grows
 * and the difference shrinks: a little turn, a shade lighter, a touch smaller,
 * or mirrored.
 */

export const ROUNDS = 12;
export const ROUND_MS = 8000;
export const SIZES = [3, 3, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7];
export const GLYPHS = ["flag", "key", "note", "bolt", "leaf", "boot"] as const;
export type Glyph = (typeof GLYPHS)[number];
export type Diff = "turn" | "shade" | "size" | "mirror";

export interface Round {
  size: number;
  glyph: Glyph;
  hue: number;
  diff: Diff;
  /** strength of the difference: degrees, lightness %, scale factor or 1 */
  amount: number;
  odd: number;
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`oddtile:${seed}`);
  const diffs: Diff[] = rng.shuffle<Diff>(["turn", "shade", "size", "mirror", "turn", "shade", "size", "mirror", "turn", "shade", "size", "turn"]);
  return SIZES.map((size, i) => {
    const t = i / (ROUNDS - 1);
    const diff = diffs[i]!;
    const amount = diff === "turn" ? Math.round(40 - 30 * t) : diff === "shade" ? Math.round(22 - 15 * t) : diff === "size" ? 0.78 + 0.15 * t : 1;
    return { size, glyph: rng.pick(GLYPHS), hue: rng.int(0, 359), diff, amount, odd: rng.int(0, size * size - 1) };
  });
}

export interface Answer {
  right: boolean;
  points: number;
  speed: number;
  mult: number;
  quality: number;
}

export const SPEED = { max: 100, windowMs: 7000, fastestMs: 500, power: 1.4 };

export function scoreAnswer(right: boolean, ms: number, streak: number, size: number): Answer {
  if (!right) return { right, points: 0, speed: 0, mult: 1, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const mult = comboMultiplier(streak);
  // Bigger grids are worth a little more.
  const base = 60 + size * 10;
  return { right, speed, mult, points: Math.round((base + speed) * mult), quality: 0.5 + speed / 200 };
}
