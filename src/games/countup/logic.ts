import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Count Up: numbers scattered on a grid (a Schulte table). Tap 1, 2, 3 ... in order, fast.
 * Four boards: a 3×3 warm-up, a 4×4, a 5×5 in clashing colours and sizes,
 * and a final 4×4 that reshuffles after every tap. All layouts come from the seed.
 */

export type Style = "plain" | "noisy" | "shuffle";

export interface Cell {
  n: number;
  /** 0..3 ink colour (noisy board), else 0 */
  ink: number;
  /** font scale 0.75..1.25 (noisy board), else 1 */
  scale: number;
  /** tilt in degrees (noisy board), else 0 */
  tilt: number;
}

export interface Board {
  index: number;
  size: number;
  count: number;
  style: Style;
  cells: Cell[];
  /** layouts[k] = the numbers in grid order after k correct taps (only one layout unless shuffling) */
  layouts: number[][];
}

export const SPECS: readonly { size: number; style: Style }[] = [
  { size: 3, style: "plain" },
  { size: 4, style: "plain" },
  { size: 5, style: "noisy" },
  { size: 4, style: "shuffle" },
];
export const TOTAL_TAPS = SPECS.reduce((t, b) => t + b.size * b.size, 0);

export function createBoards(seed: string): Board[] {
  const rng = createRng(`countup:${seed}`);
  return SPECS.map(({ size, style }, index) => {
    const count = size * size;
    const nums = Array.from({ length: count }, (_, i) => i + 1);
    const cells: Cell[] = nums.map((n) =>
      style === "noisy"
        ? { n, ink: rng.int(0, 3), scale: Math.round(rng.range(0.75, 1.25) * 100) / 100, tilt: rng.int(-14, 14) }
        : { n, ink: 0, scale: 1, tilt: 0 },
    );
    const first = rng.shuffle(nums);
    const layouts = [first];
    if (style === "shuffle") for (let k = 1; k < count; k++) layouts.push(rng.shuffle(nums));
    return { index, size, count, style, cells, layouts };
  });
}

/** Grid order for a board after `found` correct taps. */
export const layoutAt = (b: Board, found: number) => b.layouts[Math.min(found, b.layouts.length - 1)]!;

/*
 * Scoring per correct tap, by the time since the previous correct tap (or the board appearing):
 *   20 + up to 60 for speed (full under 0.35 s, nothing after 2.6 s), × combo.
 * A clean board (no wrong taps) adds 150; any board cleared adds 50.
 */
export const SPEED: SpeedCurve = { max: 60, windowMs: 2600, fastestMs: 350, power: 1.5 };
export const TAP_BASE = 20;
export const CLEAR_BONUS = 50;
export const CLEAN_BONUS = 150;

export interface Tap extends RoundOutcome {
  ok: boolean;
  ms: number;
}

export function scoreTap(ok: boolean, ms: number, streak: number): Tap {
  if (!ok) return { ok, ms, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  return { ok, ms, points: Math.round((TAP_BASE + speed) * comboMultiplier(streak)), quality: 0.3 + 0.7 * (speed / SPEED.max) };
}

export const boardBonus = (mistakes: number) => CLEAR_BONUS + (mistakes === 0 ? CLEAN_BONUS : 0);
