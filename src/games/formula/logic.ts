import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import { type Fact, FACTS } from "./data";

/**
 * Formula: a sum where every number is hidden behind a fact. "Legs on a spider × Strings on a violin".
 * Work out the facts in your head, do the maths, type the answer.
 */

export const ROUNDS = 8;
export const ROUND_MS = 45_000;
export const RIGHT = 100;
export const NEAR = 30;
const SPEED: SpeedCurve = { max: 60, windowMs: ROUND_MS, fastestMs: 4000, power: 1.4 };
export const MAX_ANSWER = 9999;

export type Op = "+" | "−" | "×";

export interface Round {
  index: number;
  facts: Fact[];
  /** ops[i] sits between facts[i] and facts[i + 1]; × binds tighter than + and −. */
  ops: Op[];
  answer: number;
}

/** Evaluate with the usual precedence: × first, then + and − left to right. */
export function evaluate(values: readonly number[], ops: readonly Op[]): number {
  const terms: number[] = [values[0]!];
  const signs: ("+" | "−")[] = [];
  ops.forEach((op, i) => {
    const v = values[i + 1]!;
    if (op === "×") terms[terms.length - 1] = terms[terms.length - 1]! * v;
    else {
      signs.push(op);
      terms.push(v);
    }
  });
  return terms.slice(1).reduce((t, v, i) => (signs[i] === "+" ? t + v : t - v), terms[0]!);
}

/** Round shapes, easiest first: two facts added, then times and minus, then three facts. */
const PLAN: Op[][] = [["+"], ["+"], ["−"], ["×"], ["+"], ["×"], ["+", "−"], ["×", "+"]];

function fits(facts: readonly Fact[], ops: readonly Op[]): boolean {
  const v = facts.map((f) => f.value);
  for (let i = 0; i < ops.length; i++) {
    const a = v[i]!;
    const b = v[i + 1]!;
    // Keep the mental maths fair: small times tables, no giant sums.
    if (ops[i] === "×" && (Math.min(a, b) > 12 || Math.min(a, b) < 2 || a * b > 600)) return false;
    if (ops[i] === "−" && i === 0 && ops.length === 1 && a - b < 1) return false;
  }
  if (ops.length === 1 && ops[0] === "+" && (v[0]! > 400 || v[1]! > 400)) return false;
  if (v.some((x) => x > 400) && ops.includes("×")) return false;
  const answer = evaluate(v, ops);
  if (answer < 1 || answer > MAX_ANSWER) return false;
  // Two facts with the same group make it feel samey; and never the same number twice.
  return new Set(facts.map((f) => f.group)).size === facts.length && new Set(v).size === v.length;
}

function pickRound(rng: Rng, ops: Op[], used: Set<string>): Fact[] {
  const pool = FACTS.filter((f) => !used.has(f.label));
  for (let attempt = 0; attempt < 2000; attempt++) {
    const facts = Array.from({ length: ops.length + 1 }, () => rng.pick(pool));
    if (new Set(facts.map((f) => f.label)).size === facts.length && fits(facts, ops)) return facts;
  }
  // A plain sum of two small facts always works.
  const small = pool.filter((f) => f.value <= 50);
  const a = small[0]!;
  const b = small.find((f) => f.group !== a.group && f.value !== a.value)!;
  ops.splice(0, ops.length, "+");
  return [a, b];
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`formula:${seed}`);
  const used = new Set<string>();
  return PLAN.map((shape, index) => {
    const ops = [...shape];
    const facts = pickRound(rng, ops, used);
    for (const f of facts) used.add(f.label);
    return { index, facts, ops, answer: evaluate(facts.map((f) => f.value), ops) };
  });
}

export interface Answer extends RoundOutcome {
  typed: number | null;
  right: boolean;
  near: boolean;
  speed: number;
  multiplier: number;
}

/** Near: off by a little, as when one fact was slightly wrong. No combo for it. */
export function isNear(answer: number, typed: number): boolean {
  return typed !== answer && Math.abs(typed - answer) <= Math.max(2, Math.round(answer * 0.05));
}

export function scoreAnswer(r: Round, typed: number | null, ms: number, streak: number): Answer {
  const right = typed === r.answer;
  const near = typed !== null && isNear(r.answer, typed);
  const speed = right ? speedBonus(ms, SPEED) : 0;
  const multiplier = right ? comboMultiplier(streak) : 1;
  const points = right ? Math.round((RIGHT + speed) * multiplier) : near ? NEAR : 0;
  return { typed, right, near, speed, multiplier, points, quality: right ? 1 : near ? 0.4 : 0 };
}
