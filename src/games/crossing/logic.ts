import { ATLAS_BY_NAME } from "@/games/kit/atlas";
import crossingData from "@/games/data/crossing.json";
import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { CITIES } from "@/games/pinpoint/logic";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Crossing: a line over the globe (parallel, meridian or great-circle flight). Pick every listed
 * country it crosses. Lines and answers come from scripts/build-geo-extra.mjs, measured on
 * Natural Earth 1:50m: a "yes" country has at least 150 km of the line inside it, a decoy is more
 * than 220 km from the line. Anything in between is never listed, so there are no trick grazes.
 */

export interface Line {
  kind: "parallel" | "meridian" | "flight";
  label: string;
  from?: string;
  to?: string;
  /** [lon, lat] points along the line */
  pts: [number, number][];
  /** world.json names it clearly crosses */
  yes: string[];
  /** world.json names it clearly misses, nearest first */
  no: string[];
}

export const LINES = crossingData as Line[];
export const ROUNDS = 6;
export const ROUND_MS = 25_000;
export const OPTIONS = 6;
export const PICK = 60;
export const PERFECT = 150;
export const SPEED: SpeedCurve = { max: 150, windowMs: ROUND_MS, fastestMs: 4_000, power: 1.4 };
/** The kind of line for each round. */
const PLAN: Line["kind"][] = ["parallel", "meridian", "flight", "parallel", "flight", "flight"];

export const labelOf = (name: string) => ATLAS_BY_NAME.get(name)?.label ?? name;
const countryOfCity = new Map(CITIES.map((c) => [c.name, c.country]));

export interface Round {
  index: number;
  line: Line;
  /** world.json names, in display order */
  options: string[];
  /** the subset of options the line crosses */
  answer: string[];
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`crossing:${seed}`);
  const used = new Set<string>();
  return PLAN.map((kind, index) => {
    const pool = rng.shuffle(LINES.filter((l) => l.kind === kind && !used.has(l.label)));
    for (const line of pool) {
      // A flight's own endpoints are a giveaway: never list them.
      const ends = new Set([countryOfCity.get(line.from ?? ""), countryOfCity.get(line.to ?? "")]);
      const yes = line.yes.filter((n) => !ends.has(labelOf(n)) && !ends.has(n));
      const no = line.no.filter((n) => !ends.has(labelOf(n)) && !ends.has(n));
      if (yes.length < 2 || no.length < 3) continue;
      const k = Math.min(yes.length, rng.int(2, 4), OPTIONS - 2);
      const answer = rng.shuffle(yes).slice(0, k);
      // Decoys lean on the closest misses: the tempting ones.
      const decoys = rng.shuffle(no.slice(0, Math.max(OPTIONS - k + 2, 6))).slice(0, OPTIONS - k);
      if (answer.length + decoys.length < OPTIONS) continue;
      used.add(line.label);
      return { index, line, options: rng.shuffle([...answer, ...decoys]), answer };
    }
    throw new Error(`crossing: no ${kind} line for round ${index}`);
  });
}

export interface Answer extends RoundOutcome {
  picked: string[];
  right: number;
  wrong: number;
  perfect: boolean;
  speed: number;
  multiplier: number;
}

export function scoreAnswer(r: Round, picked: readonly string[], ms: number, streak: number): Answer {
  const set = new Set(picked);
  const right = r.answer.filter((n) => set.has(n)).length;
  const wrong = picked.filter((n) => !r.answer.includes(n)).length;
  const perfect = right === r.answer.length && wrong === 0;
  const speed = perfect ? speedBonus(ms, SPEED) : 0;
  const multiplier = perfect ? comboMultiplier(streak) : 1;
  const base = Math.max(0, right * PICK - wrong * PICK);
  const points = Math.round((base + (perfect ? PERFECT + speed : 0)) * multiplier);
  return { picked: [...picked], right, wrong, perfect, speed, multiplier, points, quality: perfect ? 1 : Math.max(0, (right - wrong) / r.answer.length) * 0.7 };
}
