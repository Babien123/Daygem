import { comboMultiplier } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId } from "@/platform/types";

/**
 * Odometer: a counter rolls up, one number at a time. Each leg has a rule ("multiples of 7",
 * "primes", "digits add to 12"…). Hit the button while a number that fits is showing. Later legs
 * count in steps (in 3s, in 7s…) and roll faster. Every leg is checked to have a fair number of
 * hits: not so few that it's waiting, not so many that mashing pays.
 */

export type RuleKind = "multiple" | "prime" | "square" | "digitsum" | "palindrome" | "endsin";
export interface Rule {
  kind: RuleKind;
  n: number;
}

export interface Leg {
  rule: Rule;
  label: string;
  step: number;
  intervalMs: number;
  values: number[];
  /** Index of every value that fits the rule. */
  hits: number[];
}

export const LEG_GAP_MS = 1600;

const isPrime = (v: number) => {
  if (v < 2) return false;
  for (let d = 2; d * d <= v; d++) if (v % d === 0) return false;
  return true;
};
const digitSum = (v: number) => String(v).split("").reduce((t, c) => t + Number(c), 0);

export function fits(rule: Rule, v: number): boolean {
  switch (rule.kind) {
    case "multiple":
      return v % rule.n === 0;
    case "prime":
      return isPrime(v);
    case "square":
      return Number.isInteger(Math.sqrt(v));
    case "digitsum":
      return digitSum(v) === rule.n;
    case "palindrome":
      return v >= 10 && String(v) === String(v).split("").reverse().join("");
    case "endsin":
      return v % 10 === rule.n;
  }
}

export function ruleLabel(rule: Rule): string {
  switch (rule.kind) {
    case "multiple":
      return `Multiples of ${rule.n}`;
    case "prime":
      return "Primes";
    case "square":
      return "Square numbers";
    case "digitsum":
      return `Digits add up to ${rule.n}`;
    case "palindrome":
      return "Palindromes";
    case "endsin":
      return `Ends in ${rule.n}`;
  }
}

interface LegPlan {
  rules: Rule[];
  steps: number[];
  start: [number, number];
  intervalMs: number;
  count: number;
}

const m = (n: number): Rule => ({ kind: "multiple", n });
const T0: Rule[] = [m(3), m(4), { kind: "digitsum", n: 9 }, { kind: "digitsum", n: 10 }];
const T1: Rule[] = [m(6), m(7), m(8), m(9), { kind: "prime", n: 0 }, { kind: "digitsum", n: 11 }];
const T2: Rule[] = [m(7), m(11), m(12), m(13), { kind: "digitsum", n: 12 }, { kind: "digitsum", n: 14 }, { kind: "palindrome", n: 0 }];
const T3: Rule[] = [m(7), m(12), m(13), m(15), m(17), { kind: "prime", n: 0 }, { kind: "square", n: 0 }, { kind: "digitsum", n: 15 }];

const PLAN: Record<DifficultyId, LegPlan[]> = {
  easy: [
    { rules: [m(5), m(4), { kind: "endsin", n: 4 }], steps: [1], start: [1, 20], intervalMs: 1100, count: 10 },
    { rules: T0, steps: [1], start: [10, 40], intervalMs: 1050, count: 10 },
    { rules: T0, steps: [1], start: [30, 70], intervalMs: 1000, count: 11 },
    { rules: T1, steps: [1], start: [20, 80], intervalMs: 950, count: 11 },
    { rules: T1, steps: [1, 2], start: [40, 98], intervalMs: 950, count: 12 },
  ],
  normal: [
    { rules: T0, steps: [1], start: [10, 40], intervalMs: 1000, count: 10 },
    { rules: T1, steps: [1], start: [30, 85], intervalMs: 950, count: 11 },
    { rules: T1, steps: [2, 3], start: [40, 120], intervalMs: 900, count: 12 },
    { rules: T2, steps: [1, 3], start: [100, 300], intervalMs: 860, count: 12 },
    { rules: T2, steps: [2, 3, 5], start: [150, 500], intervalMs: 820, count: 13 },
  ],
  hard: [
    { rules: T1, steps: [1, 2], start: [30, 90], intervalMs: 900, count: 12 },
    { rules: T2, steps: [1, 3], start: [100, 300], intervalMs: 850, count: 12 },
    { rules: T2, steps: [3, 4, 5], start: [150, 500], intervalMs: 800, count: 13 },
    { rules: T3, steps: [1, 7], start: [200, 700], intervalMs: 760, count: 13 },
    { rules: T3, steps: [6, 7, 9, 11], start: [300, 900], intervalMs: 720, count: 14 },
  ],
};

function makeLeg(rng: Rng, plan: LegPlan, prev: Rule | null): Leg {
  for (let t = 0; ; t++) {
    const rule = rng.pick(plan.rules);
    if (prev && rule.kind === prev.kind && rule.n === prev.n && t < 50) continue;
    const step = rng.pick(plan.steps);
    const start = rng.int(plan.start[0], plan.start[1]);
    const values = Array.from({ length: plan.count }, (_, i) => start + i * step);
    const hits = values.flatMap((v, i) => (fits(rule, v) ? [i] : []));
    // Between 3 and ~40% hits, not on the very first number, and never two in a row more than once.
    const pairs = hits.filter((h, i) => i > 0 && hits[i - 1] === h - 1).length;
    const fair = hits.length >= 3 && hits.length <= Math.ceil(plan.count * 0.4) && hits[0] !== 0 && pairs <= 1;
    if (fair || t > 400) return { rule, label: ruleLabel(rule) + (step > 1 ? ` · counting in ${step}s` : ""), step, intervalMs: plan.intervalMs, values, hits };
  }
}

export function createLegs(seed: string, difficulty: DifficultyId = "normal"): Leg[] {
  const rng = createRng(`odometer:${seed}:${difficulty}`);
  const legs: Leg[] = [];
  for (const p of PLAN[difficulty]) legs.push(makeLeg(rng, p, legs[legs.length - 1]?.rule ?? null));
  return legs;
}

/** Where the reel is at `t` ms after the start: leg, value index (-1 in the gap before a leg) or done. */
export function reelAt(legs: readonly Leg[], t: number): { leg: number; index: number; done: boolean; legStart: number } {
  let at = 0;
  for (let l = 0; l < legs.length; l++) {
    const leg = legs[l]!;
    if (t < at + LEG_GAP_MS) return { leg: l, index: -1, done: false, legStart: at + LEG_GAP_MS };
    at += LEG_GAP_MS;
    const len = leg.values.length * leg.intervalMs;
    if (t < at + len) return { leg: l, index: Math.floor((t - at) / leg.intervalMs), done: false, legStart: at };
    at += len;
  }
  return { leg: legs.length - 1, index: legs[legs.length - 1]!.values.length, done: true, legStart: at };
}

export const reelLength = (legs: readonly Leg[]) => legs.reduce((t, l) => t + LEG_GAP_MS + l.values.length * l.intervalMs, 0);

export const HIT_BASE = 100;
export const WRONG_PENALTY = 60;
/** A hit: 100, up to +60 for hitting early in the number's window, × combo. */
export function hitPoints(reactMs: number, intervalMs: number, streak: number): { points: number; speed: number; multiplier: number } {
  const frac = Math.min(1, Math.max(0, reactMs / intervalMs));
  const speed = Math.round(60 * (1 - frac));
  const multiplier = comboMultiplier(streak);
  return { points: Math.round((HIT_BASE + speed) * multiplier), speed, multiplier };
}
