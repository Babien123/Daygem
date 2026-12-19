import { lerp } from "@/games/kit/reaction-kit";
import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Arrows: a row of five arrows. Answer the direction of the MIDDLE one, ignoring its neighbours
 * (a flanker test). First the neighbours mostly agree, then mostly lie. In the last stretch the rule
 * changes: answer the one glowing arrow, wherever it sits in the row.
 */

export type Dir = "left" | "right";
export type Rule = "middle" | "glow";

export const TRIALS = 36;
export const ROW = 5;
/** Trial index where each stage starts. */
export const LIARS_FROM = 8;
export const GLOW_FROM = 22;

export interface Trial {
  index: number;
  rule: Rule;
  /** the five arrows, left to right */
  arrows: Dir[];
  /** which arrow counts */
  target: number;
  answer: Dir;
  /** true when the rule changed with this trial (show the banner) */
  ruleChange: boolean;
  /** pause before the row appears, ms */
  gapMs: number;
  /** how long you have to answer, ms */
  windowMs: number;
}

const flip = (d: Dir): Dir => (d === "left" ? "right" : "left");

export function createTrials(seed: string): Trial[] {
  const rng = createRng(`arrows:${seed}`);
  const out: Trial[] = [];
  for (let index = 0; index < TRIALS; index++) {
    const rule: Rule = index >= GLOW_FROM ? "glow" : "middle";
    const p = index / (TRIALS - 1);
    let answer: Dir = rng.next() < 0.5 ? "left" : "right";
    // No three answers the same in a row: that's a rhythm, not a reaction.
    if (out.length >= 2 && out[index - 1]!.answer === answer && out[index - 2]!.answer === answer) answer = flip(answer);
    const target = rule === "middle" ? 2 : rng.pick([0, 1, 3, 4]);
    // How likely the other arrows point the wrong way.
    const lie = index < LIARS_FROM ? 0.25 : rule === "middle" ? 0.7 : 0.6;
    const arrows: Dir[] = [];
    if (rng.next() < lie) {
      // A liar row: every other arrow points against the answer.
      for (let k = 0; k < ROW; k++) arrows.push(k === target ? answer : flip(answer));
    } else if (index >= LIARS_FROM && rng.next() < 0.35) {
      // Mixed: neighbours scattered both ways.
      for (let k = 0; k < ROW; k++) arrows.push(k === target ? answer : rng.next() < 0.5 ? "left" : "right");
    } else {
      for (let k = 0; k < ROW; k++) arrows.push(answer);
    }
    // In the glow stage the middle arrow always lies: it is the habit you must break.
    if (rule === "glow") arrows[2] = flip(answer);
    const ruleChange = index === GLOW_FROM || index === LIARS_FROM;
    const gapMs = Math.round(rng.range(260, 520) + (ruleChange ? (index === GLOW_FROM ? 1900 : 900) : 0));
    const windowMs = Math.round(lerp(1700, 950, p));
    out.push({ index, rule, arrows, target, answer, ruleChange, gapMs, windowMs });
  }
  return out;
}

export const SPEED: SpeedCurve = { max: 70, windowMs: 1100, fastestMs: 280, power: 1.4 };
export const BASE = 30;

export type Kind = "hit" | "wrong" | "miss";
export interface Answer extends RoundOutcome {
  kind: Kind;
  ms: number;
}

export function scoreAnswer(kind: Kind, ms: number, streak: number): Answer {
  if (kind !== "hit") return { kind, ms, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  return { kind, ms, points: Math.round((BASE + speed) * comboMultiplier(streak)), quality: 0.3 + 0.7 * (speed / SPEED.max) };
}

/** True when the arrows around the target disagree with it (the hard kind). */
export const isLiar = (t: Trial) => t.arrows.some((d, k) => k !== t.target && d !== t.answer);
