import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import { type Element, ELEMENTS } from "./data";

/** Elements: name to symbol (and some rounds symbol to name), four options, eight seconds. */

export const ROUNDS = 12;
export const ROUND_MS = 8000;
const SPEED: SpeedCurve = { max: 150, windowMs: ROUND_MS, fastestMs: 600, power: 1.6 };
/** Tier per round: four easy, four medium, three hard and one expert to finish. */
const PLAN: (1 | 2 | 3 | 4)[] = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 4];
/** Rounds that show the symbol and ask for the name. */
const REVERSE = new Set([2, 5, 8, 11]);

export interface Round {
  index: number;
  element: Element;
  /** "name": show the name, pick the symbol. "symbol": show the symbol, pick the name. */
  ask: "name" | "symbol";
  options: string[];
  answer: string;
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`elements:${seed}`);
  const used = new Set<string>();
  return PLAN.map((tier, index) => {
    const element = rng.pick(ELEMENTS.filter((e) => e.tier === tier && !used.has(e.name)));
    used.add(element.name);
    if (REVERSE.has(index)) {
      // Names whose symbol starts with the same letter are the natural confusions (S: sulfur, silicon, scandium).
      const first = element.symbol[0]!;
      const near = rng.shuffle(ELEMENTS.filter((e) => e !== element && (e.symbol[0] === first || e.name[0] === first)));
      const rest = rng.shuffle(ELEMENTS.filter((e) => e !== element && !near.includes(e)));
      const wrong = [...near, ...rest].slice(0, 3).map((e) => e.name);
      return { index, element, ask: "symbol", options: rng.shuffle([element.name, ...wrong]), answer: element.name };
    }
    const wrong = new Set<string>();
    for (const t of rng.shuffle(element.traps)) if (wrong.size < 2 && t !== element.symbol) wrong.add(t);
    // Fill with letters taken from the name, the way people guess.
    const n = element.name;
    const guesses = rng.shuffle([n[0]!, ...[...n.slice(1).toLowerCase()].map((c) => n[0]! + c)]);
    for (const g of guesses) if (wrong.size < 3 && g !== element.symbol) wrong.add(g);
    return { index, element, ask: "name", options: rng.shuffle([element.symbol, ...wrong]), answer: element.symbol };
  });
}

export interface Answer extends RoundOutcome {
  picked: string | null;
  right: boolean;
  speed: number;
  multiplier: number;
}

export function scoreAnswer(r: Round, picked: string | null, ms: number, streak: number): Answer {
  const right = picked === r.answer;
  if (!right) return { picked, right, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { picked, right, speed, multiplier, points: Math.round((100 + speed) * multiplier), quality: 0.5 + speed / SPEED.max / 2 };
}
