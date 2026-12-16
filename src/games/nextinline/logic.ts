import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Next in Line: spot the rule, pick the next number. Ten sequences, getting harder.
 * Every sequence is generated from a rule we can name, so the reveal can explain it.
 */

export const ROUNDS = 10;
export const ROUND_MS = 15_000;
export const SHOWN = 5;

export interface Puzzle {
  index: number;
  terms: number[]; // SHOWN terms
  answer: number;
  options: number[]; // 4, shuffled, includes answer
  rule: string;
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
    const a = r.int(60, 120);
    const d = r.int(4, 13);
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

const TIERS: Gen[][] = [easy, easy, easy, medium, medium, medium, medium, hard, hard, hard];

export function createPuzzles(seed: string): Puzzle[] {
  const rng = createRng(`nextinline:${seed}`);
  const usedRules = new Set<string>();
  return TIERS.map((tier, index) => {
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
      return { index, terms: seq.slice(0, SHOWN), answer, options, rule };
    }
  });
}

export const SPEED: SpeedCurve = { max: 150, windowMs: ROUND_MS, fastestMs: 1500, power: 2 };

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
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  const points = Math.round((100 + speed) * multiplier);
  return { correct, picked, ms, speed, multiplier, points, quality: 0.5 + 0.5 * (1 - Math.min(1, ms / ROUND_MS)) };
}
