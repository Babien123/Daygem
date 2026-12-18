import { lerp } from "@/games/kit/reaction-kit";
import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Twins: two cards flip to new symbols together, again and again. Tap the instant they match
 * (same shape AND same colour). After a calm start, near-misses appear: same shape in another
 * colour, or same colour in another shape. The flips speed up. All from the seed.
 */

export const SHAPES = ["circle", "triangle", "square", "diamond", "star", "hexagon"] as const;
export type Shape = (typeof SHAPES)[number];
/** Four inks picked to stay far apart even on a dim or washed-out phone screen. */
export const INKS = ["#ff5a4f", "#3db4ff", "#ffd23f", "#4fe08a"] as const;
export const INK_NAMES = ["red", "blue", "yellow", "green"] as const;

export interface Sym {
  shape: number;
  ink: number;
}

export interface Flip {
  index: number;
  left: Sym;
  right: Sym;
  match: boolean;
  /** a near-miss: one of shape or colour is shared */
  lure: boolean;
  /** how long this pair stays up, ms */
  durMs: number;
}

export const FLIPS = 52;
const LURES_FROM = 10;

const same = (a: Sym, b: Sym) => a.shape === b.shape && a.ink === b.ink;

export function createFlips(seed: string): Flip[] {
  const rng = createRng(`twins:${seed}`);
  const sym = (): Sym => ({ shape: rng.int(0, SHAPES.length - 1), ink: rng.int(0, INKS.length - 1) });
  const out: Flip[] = [];
  let sinceMatch = 0;
  for (let index = 0; index < FLIPS; index++) {
    const p = index / (FLIPS - 1);
    const prev = out[index - 1];
    // Matches: never back to back, never more than 5 flips apart, about one in three or four.
    const match = index >= 2 && sinceMatch >= 1 && (sinceMatch >= 5 || rng.next() < 0.36);
    // Each card always changes, so every flip is visibly new.
    let left = sym();
    for (let g = 0; prev && (same(left, prev.left) || (match && same(left, prev.right))) && g < 30; g++) left = sym();
    const pickRight = (): { right: Sym; lure: boolean } => {
      if (match) return { right: { ...left }, lure: false };
      if (index >= LURES_FROM && rng.next() < lerp(0.35, 0.6, p)) {
        const keepShape = rng.next() < 0.5;
        return {
          lure: true,
          right: keepShape
            ? { shape: left.shape, ink: (left.ink + rng.int(1, INKS.length - 1)) % INKS.length }
            : { shape: (left.shape + rng.int(1, SHAPES.length - 1)) % SHAPES.length, ink: left.ink },
        };
      }
      return { lure: false, right: { shape: (left.shape + rng.int(1, SHAPES.length - 1)) % SHAPES.length, ink: (left.ink + rng.int(1, INKS.length - 1)) % INKS.length } };
    };
    let { right, lure } = pickRight();
    for (let g = 0; prev && same(right, prev.right) && g < 30; g++) ({ right, lure } = pickRight());
    sinceMatch = match ? 0 : sinceMatch + 1;
    const durMs = Math.round(lerp(1250, 620, p) * (match ? 1 : rng.range(0.85, 1.1)));
    out.push({ index, left, right, match: same(left, right), lure, durMs });
  }
  return out;
}

export const SPEED: SpeedCurve = { max: 70, windowMs: 900, fastestMs: 230, power: 1.3 };
export const BASE = 40;
/** A tap on a non-matching pair. */
export const FALSE_TAP = -30;

export type Kind = "hit" | "false" | "miss";
export interface Call extends RoundOutcome {
  kind: Kind;
  ms: number;
}

export function scoreCall(kind: Kind, ms: number, streak: number): Call {
  if (kind === "false") return { kind, ms, points: FALSE_TAP, quality: 0 };
  if (kind === "miss") return { kind, ms, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  return { kind, ms, points: Math.round((BASE + speed) * comboMultiplier(streak)), quality: 0.3 + 0.7 * (speed / SPEED.max) };
}
