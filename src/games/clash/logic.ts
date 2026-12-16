import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Clash: a colour word is printed in a colour. Tap the INK colour, not the word.
 * Your brain reads the word first; that's the whole game. 30 seconds.
 */

export const TIME_MS = 30_000;
export const COLORS = [
  { id: "red", label: "RED", ink: "#ff5a4e" },
  { id: "blue", label: "BLUE", ink: "#4f8dff" },
  { id: "green", label: "GREEN", ink: "#3fcf7f" },
  { id: "yellow", label: "YELLOW", ink: "#ffd23f" },
] as const;
export type ColorId = (typeof COLORS)[number]["id"];

export interface Card {
  index: number;
  word: ColorId;
  ink: ColorId;
  /** button order for this card (after card 15 the buttons start to shuffle) */
  order: ColorId[];
}

export function createCards(seed: string, count = 120): Card[] {
  const rng = createRng(`clash:${seed}`);
  const ids = COLORS.map((c) => c.id);
  const out: Card[] = [];
  for (let index = 0; index < count; index++) {
    let ink = rng.pick(ids);
    // Avoid the same ink twice in a row, so every card is a new decision.
    while (ink === out[index - 1]?.ink) ink = rng.pick(ids);
    // Mostly mismatched: matching cards are the rare relief.
    let word: ColorId = ink;
    if (rng.next() < 0.8) while (word === ink) word = rng.pick(ids);
    const order = index >= 15 ? rng.shuffle(ids) : [...ids];
    out.push({ index, word, ink, order });
  }
  return out;
}

export const SPEED: SpeedCurve = { max: 40, windowMs: 2000, fastestMs: 350, power: 1.5 };

export interface Tap extends RoundOutcome {
  correct: boolean;
  ms: number;
}

/** 20 for the right ink plus up to 40 for speed, times the combo. A wrong tap scores 0 and breaks the combo. */
export function scoreTap(card: Card, picked: ColorId, ms: number, streak: number): Tap {
  const correct = picked === card.ink;
  if (!correct) return { correct, ms, points: 0, quality: 0 };
  return { correct, ms, points: Math.round((20 + speedBonus(ms, SPEED)) * comboMultiplier(streak)), quality: 1 - Math.min(1, ms / 2000) };
}
