import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Next in Line: spot the rule, pick the next number. Ten sequences, getting harder.
 * Every sequence is generated from a rule we can name, so the reveal can explain it.
 */

export const ROUNDS = 10;
/** Seconds per sequence, by difficulty. Normal (the daily) is 15 s. */
export const ROUND_MS_BY: Record<DifficultyId, number> = { easy: 20_000, normal: 15_000, hard: 15_000 };
export const ROUND_MS = ROUND_MS_BY.normal;
export const SHOWN = 5;

export interface Puzzle {
  index: number;
  terms: number[]; // SHOWN terms
  answer: number;
  options: number[]; // 4, shuffled, includes answer
  rule: string;
  /** Time to answer, in ms. */
  timeMs: number;
}

type Gen = (rng: Rng) => { seq: number[]; rule: string; decoys: number[] };

const take = (n: number, f: (i: number) => number) => Array.from({ length: n }, (_, i) => f(i));

const easy: Gen[] = [
  (r) => {
    const a = r.int(2, 30);
    const d = r.int(3, 12);
    const seq = take(SHOWN + 1, (i) => a + d * i);
    return { seq, rule: `+${d} each time`, decoys: [seq[SHOWN]! + d, seq[SHOWN]! - 1, seq[SHOWN]! + 2] };
  },
  (r) => {
    const a0 = r.int(60, 120);
    const d = r.int(4, 13);
    // Keep the answer above zero (60 − 5×13 went negative). Same draws, so other puzzles don't change.
    const a = a0 - d * SHOWN < 5 ? a0 + d * SHOWN : a0;
    const seq = take(SHOWN + 1, (i) => a - d * i);
    return { seq, rule: `−${d} each time`, decoys: [seq[SHOWN]! - d, seq[SHOWN]! + 1, seq[SHOWN]! - 2] };
  },
  (r) => {
    const a = r.int(1, 5);
    const k = r.pick([2, 3]);
    const seq = take(SHOWN + 1, (i) => a * k ** i);
    return { seq, rule: `×${k} each time`, decoys: [seq[SHOWN - 1]! + (seq[SHOWN - 1]! - seq[SHOWN - 2]!), seq[SHOWN]! + k, seq[SHOWN]! * k] };
  },
];

const medium: Gen[] = [
  (r) => {
    // Growing steps: +a, +a+1, +a+2 ...
    const start = r.int(1, 20);
    const a = r.int(1, 4);
    const seq = [start];
    for (let i = 0; i < SHOWN; i++) seq.push(seq[i]! + a + i);
    return { seq, rule: `the step grows by 1 (+${a}, +${a + 1}, +${a + 2} …)`, decoys: [seq[SHOWN]! - 1, seq[SHOWN]! + 1, 2 * seq[SHOWN - 1]! - seq[SHOWN - 2]!] };
  },
  (r) => {
    const off = r.int(0, 4);
    const seq = take(SHOWN + 1, (i) => (i + 1 + off) ** 2);
    return { seq, rule: `square numbers (${1 + off}², ${2 + off}², ${3 + off}² …)`, decoys: [seq[SHOWN]! - 2, seq[SHOWN]! + (SHOWN + off), 2 * seq[SHOWN - 1]! - seq[SHOWN - 2]!] };
  },
  (r) => {
    const a = r.int(1, 6);
    const b = r.int(1, 6);
    const seq = [a, b];
    while (seq.length < SHOWN + 1) seq.push(seq[seq.length - 1]! + seq[seq.length - 2]!);
    return { seq, rule: "each number is the sum of the two before it", decoys: [seq[SHOWN]! + 1, seq[SHOWN]! - 2, 2 * seq[SHOWN - 1]!] };
  },
  (r) => {
    // Alternating: +a, −b
    const start = r.int(5, 30);
    const a = r.int(5, 12);
    const b = r.int(1, a - 2);
    const seq = [start];
    for (let i = 0; i < SHOWN; i++) seq.push(seq[i]! + (i % 2 === 0 ? a : -b));
    return { seq, rule: `alternately +${a} and −${b}`, decoys: [seq[SHOWN - 1]! - b, seq[SHOWN - 1]! + b, seq[SHOWN]! + a] };
  },
];

const hard: Gen[] = [
  (r) => {
    // ×k then +c
    const k = 2;
    const c = r.int(1, 4);
    const seq = [r.int(1, 4)];
    while (seq.length < SHOWN + 1) seq.push(seq[seq.length - 1]! * k + c);
    return { seq, rule: `×2, then +${c}`, decoys: [seq[SHOWN]! - c, seq[SHOWN]! + c, seq[SHOWN - 1]! * 2] };
  },
  (r) => {
    // Two interleaved sequences
    const a = r.int(1, 9);
    const da = r.int(2, 6);
    const b = r.int(20, 40);
    const db = r.int(2, 5);
    const seq = take(SHOWN + 1, (i) => (i % 2 === 0 ? a + da * (i / 2) : b - db * ((i - 1) / 2)));
    return { seq, rule: `two sequences woven together: +${da} and −${db}`, decoys: [seq[SHOWN - 1]! - db, seq[SHOWN - 2]! + da, seq[SHOWN]! + da] };
  },
  (r) => {
    // Differences double: +a, +2a, +4a ...
    const start = r.int(1, 10);
    const a = r.int(1, 3);
    const seq = [start];
    for (let i = 0; i < SHOWN; i++) seq.push(seq[i]! + a * 2 ** i);
    return { seq, rule: `the step doubles (+${a}, +${2 * a}, +${4 * a} …)`, decoys: [seq[SHOWN]! - a * 2 ** (SHOWN - 1), seq[SHOWN]! + a, 2 * seq[SHOWN - 1]!] };
  },
  (r) => {
    const off = r.int(0, 2);
    const seq = take(SHOWN + 1, (i) => (i + 1 + off) ** 3);
    return { seq, rule: `cube numbers (${1 + off}³, ${2 + off}³ …)`, decoys: [seq[SHOWN]! - 10, seq[SHOWN]! + 25, (SHOWN + 1 + off) ** 2 * 4] };
  },
  (r) => {
    // n² + c alternating sign? Keep it clean: n*(n+1) (pronic)
    const off = r.int(1, 4);
    const seq = take(SHOWN + 1, (i) => (i + off) * (i + off + 1));
    return { seq, rule: `n × (n+1): ${off}×${off + 1}, ${off + 1}×${off + 2} …`, decoys: [seq[SHOWN]! - 2, seq[SHOWN]! + 2, 2 * seq[SHOWN - 1]! - seq[SHOWN - 2]!] };
  },
];

/** Hard mode only: rules that take two steps of thought. Kept apart so normal dailies don't change. */
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61];
const expert: Gen[] = [
  (r) => {
    const o = r.int(0, 6);
    const seq = PRIMES.slice(o, o + SHOWN + 1);
    const last = seq[SHOWN - 1]!;
    return { seq, rule: "prime numbers, in order", decoys: [last + 2, seq[SHOWN]! + 2, 2 * last - seq[SHOWN - 2]!].filter((d) => d !== seq[SHOWN]) };
  },
  (r) => {
    // ×3 then −c
    const c = r.int(1, 4);
    const seq = [r.int(c + 1, c + 3)];
    while (seq.length < SHOWN + 1) seq.push(seq[seq.length - 1]! * 3 - c);
    return { seq, rule: `×3, then −${c}`, decoys: [seq[SHOWN - 1]! * 3, seq[SHOWN]! + 2 * c, seq[SHOWN - 1]! * 3 + c] };
  },
  (r) => {
    // Second step grows: +a, +a+d, +a+2d (d >= 2)
    const start = r.int(1, 15);
    const a = r.int(1, 5);
    const d = r.int(2, 4);
    const seq = [start];
    for (let i = 0; i < SHOWN; i++) seq.push(seq[i]! + a + d * i);
    return { seq, rule: `the step grows by ${d} (+${a}, +${a + d}, +${a + 2 * d} …)`, decoys: [seq[SHOWN]! - d, seq[SHOWN]! + d, 2 * seq[SHOWN - 1]! - seq[SHOWN - 2]!] };
  },
  (r) => {
    // Alternately ×2 and +c
    const c = r.int(2, 7);
    const seq = [r.int(1, 6)];
    for (let i = 0; i < SHOWN; i++) seq.push(i % 2 === 0 ? seq[i]! * 2 : seq[i]! + c);
    return { seq, rule: `alternately ×2 and +${c}`, decoys: [seq[SHOWN - 1]! + c, seq[SHOWN - 1]! * 2 + c, seq[SHOWN]! + 1] };
  },
  (r) => {
    // Each number is the sum of the three before it
    const seq = [r.int(1, 3), r.int(1, 4), r.int(2, 5)];
    while (seq.length < SHOWN + 1) seq.push(seq[seq.length - 1]! + seq[seq.length - 2]! + seq[seq.length - 3]!);
    return { seq, rule: "each number is the sum of the three before it", decoys: [seq[SHOWN - 1]! + seq[SHOWN - 2]!, seq[SHOWN]! + 1, 2 * seq[SHOWN - 1]!] };
  },
  (r) => {
    const off = r.int(1, 4);
    const seq = take(SHOWN + 1, (i) => ((i + off) * (i + off + 1)) / 2);
    return { seq, rule: `triangle numbers (add ${off + 1}, then ${off + 2}, then ${off + 3} …)`, decoys: [seq[SHOWN]! + 1, seq[SHOWN]! - 1, 2 * seq[SHOWN - 1]! - seq[SHOWN - 2]!] };
  },
];

const TIERS: Record<DifficultyId, Gen[][]> = {
  easy: [easy, easy, easy, easy, easy, easy, medium, medium, medium, medium],
  normal: [easy, easy, easy, medium, medium, medium, medium, hard, hard, hard],
  hard: [medium, medium, hard, hard, hard, hard, expert, expert, expert, expert],
};

export function createPuzzles(seed: string, difficulty: DifficultyId = "normal"): Puzzle[] {
  const rng = createRng(difficulty === "normal" ? `nextinline:${seed}` : `nextinline:${difficulty}:${seed}`);
  const usedRules = new Set<string>();
  const timeMs = ROUND_MS_BY[difficulty];
  return TIERS[difficulty].map((tier, index) => {
    for (let k = 0; ; k++) {
      const g = rng.pick(tier);
      const { seq, rule, decoys } = g(rng);
      const kind = rule.replace(/\d+/g, "#");
      if (usedRules.has(kind) && k < 20) continue;
      usedRules.add(kind);
      const answer = seq[SHOWN]!;
      const opts = new Set<number>([answer]);
      for (const d of decoys) if (d !== answer && d > 0 && Number.isInteger(d)) opts.add(d);
      let bump = 1;
      while (opts.size < 4) {
        opts.add(answer + (bump % 2 ? bump : -bump) * Math.max(1, Math.round(Math.abs(answer) * 0.05)));
        bump++;
      }
      const options = rng.shuffle([...opts].slice(0, 4));
      return { index, terms: seq.slice(0, SHOWN), answer, options, rule, timeMs };
    }
  });
}

export const SPEED: SpeedCurve = { max: 150, windowMs: ROUND_MS, fastestMs: 1500, power: 2 };
const speedFor = (p: Puzzle): SpeedCurve => (p.timeMs === ROUND_MS ? SPEED : { ...SPEED, windowMs: p.timeMs });

export interface Answer extends RoundOutcome {
  correct: boolean;
  picked: number | null;
  ms: number;
  speed: number;
  multiplier: number;
}

/** 100 for a right answer, up to 150 more for speed, times the combo. */
export function scoreAnswer(p: Puzzle, picked: number | null, ms: number, streak: number): Answer {
  const correct = picked === p.answer;
  if (!correct) return { correct, picked, ms, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, speedFor(p));
  const multiplier = comboMultiplier(streak);
  const points = Math.round((100 + speed) * multiplier);
  return { correct, picked, ms, speed, multiplier, points, quality: 0.5 + 0.5 * (1 - Math.min(1, ms / p.timeMs)) };
}
