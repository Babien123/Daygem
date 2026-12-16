import { comboMultiplier, type SpeedCurve, speedBonus } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Counterweight: balanced scales tell you how shapes relate. Work out how many
 * circles balance the last scale. Every puzzle is generated from the seed and
 * checked to have exactly one answer.
 */

export type Shape = "circle" | "square" | "triangle" | "diamond";
/** The circle is the unit everything is measured in. */
export const UNKNOWN_SHAPES: readonly Shape[] = ["square", "triangle", "diamond"];

/** A multiset of shapes on one pan. */
export type Pan = Partial<Record<Shape, number>>;

export interface Clue {
  left: Pan;
  right: Pan;
}

export interface Round {
  index: number;
  /** Hidden weights, in circles. */
  weights: Record<Shape, number>;
  clues: Clue[];
  /** Shapes on the question scale's left pan. */
  question: Pan;
  /** Circles that balance the question. */
  answer: number;
  /** Four options, ascending, one of them the answer. */
  choices: number[];
  timeMs: number;
}

export const ROUNDS = 5;
/** Per round: unknown shapes, and how many clues may simply say "this = N circles". */
const LEVELS = [
  { unknowns: 1, direct: 1, timeMs: 20_000 },
  { unknowns: 2, direct: 2, timeMs: 25_000 },
  { unknowns: 2, direct: 1, timeMs: 30_000 },
  { unknowns: 3, direct: 1, timeMs: 40_000 },
  { unknowns: 3, direct: 1, timeMs: 45_000 },
] as const;
const MAX_ON_PAN = 5;
const MAX_ANSWER = 20;

export const panWeight = (pan: Pan, w: Record<Shape, number>) =>
  (Object.entries(pan) as [Shape, number][]).reduce((t, [k, n]) => t + n * w[k], 0);
export const panCount = (pan: Pan) => Object.values(pan).reduce((t, n) => t + (n ?? 0), 0);
const shapesIn = (pan: Pan) => (Object.keys(pan) as Shape[]).filter((k) => (pan[k] ?? 0) > 0);
const isCirclesOnly = (pan: Pan) => shapesIn(pan).every((k) => k === "circle");

function randomPan(rng: Rng, from: readonly Shape[], minItems: number, maxItems: number): Pan {
  const pan: Pan = {};
  const n = rng.int(minItems, maxItems);
  for (let i = 0; i < n; i++) {
    const k = rng.pick(from);
    pan[k] = (pan[k] ?? 0) + 1;
  }
  return pan;
}

/** All pans built from `from` (no more than MAX_ON_PAN items) that weigh exactly `target`. */
function pansWeighing(target: number, from: readonly Shape[], w: Record<Shape, number>): Pan[] {
  const out: Pan[] = [];
  const walk = (i: number, left: number, items: number, pan: Pan) => {
    if (left === 0) {
      if (items > 0) out.push({ ...pan });
      return;
    }
    if (i >= from.length || items >= MAX_ON_PAN) return;
    const k = from[i]!;
    for (let n = 0; n * w[k] <= left && items + n <= MAX_ON_PAN; n++) {
      if (n > 0) pan[k] = n;
      else delete pan[k];
      walk(i + 1, left - n * w[k], items + n, pan);
    }
    delete pan[k];
  };
  walk(0, target, 0, {});
  return out;
}

/** Rank of the clue system over the unknown shapes (circle weight fixed at 1). */
export function rankOf(clues: readonly Clue[], unknowns: readonly Shape[]): number {
  const rows = clues.map((c) => unknowns.map((k) => (c.left[k] ?? 0) - (c.right[k] ?? 0)));
  let rank = 0;
  for (let col = 0; col < unknowns.length && rank < rows.length; col++) {
    let pivot = -1;
    for (let r = rank; r < rows.length; r++) if (Math.abs(rows[r]![col]!) > 1e-9) pivot = r;
    if (pivot < 0) continue;
    [rows[rank], rows[pivot]] = [rows[pivot]!, rows[rank]!];
    for (let r = 0; r < rows.length; r++) {
      if (r === rank) continue;
      const f = rows[r]![col]! / rows[rank]![col]!;
      rows[r] = rows[r]!.map((v, j) => v - f * rows[rank]![j]!);
    }
    rank++;
  }
  return rank;
}

/** Every integer weight assignment 1..maxW that satisfies the clues. For tests and checks. */
export function integerSolutions(clues: readonly Clue[], unknowns: readonly Shape[], maxW = 15): Record<Shape, number>[] {
  const out: Record<Shape, number>[] = [];
  const w: Record<Shape, number> = { circle: 1, square: 0, triangle: 0, diamond: 0 };
  const walk = (i: number) => {
    if (i === unknowns.length) {
      if (clues.every((c) => panWeight(c.left, w) === panWeight(c.right, w))) out.push({ ...w });
      return;
    }
    for (let v = 1; v <= maxW; v++) {
      w[unknowns[i]!] = v;
      walk(i + 1);
    }
  };
  walk(0);
  return out;
}

function makeRound(rng: Rng, index: number): Round {
  const level = LEVELS[index]!;
  for (let attempt = 0; attempt < 5000; attempt++) {
    const unknowns = UNKNOWN_SHAPES.slice(0, level.unknowns);
    const pool = rng.shuffle([2, 3, 4, 5, 6, 7].slice(0, level.unknowns === 1 ? 4 : 6));
    const weights: Record<Shape, number> = { circle: 1, square: 0, triangle: 0, diamond: 0 };
    unknowns.forEach((k, i) => (weights[k] = pool[i]!));

    const clues: Clue[] = [];
    let direct = 0;
    for (let tries = 0; clues.length < level.unknowns && tries < 200; tries++) {
      // Left pan: one or two kinds of unknown. Right pan: anything else that balances it.
      const left = randomPan(rng, rng.shuffle(unknowns).slice(0, rng.int(1, Math.min(2, unknowns.length))), 1, index < 2 ? 2 : 3);
      const others: Shape[] = (["circle", ...unknowns] as Shape[]).filter((k) => !shapesIn(left).includes(k));
      const options = pansWeighing(panWeight(left, weights), others, weights).filter((p) => panCount(p) <= MAX_ON_PAN);
      if (!options.length) continue;
      const right = rng.pick(options);
      const isDirect = isCirclesOnly(right);
      if (isDirect && direct >= level.direct) continue;
      const clue = { left, right };
      if (rankOf([...clues, clue], unknowns) !== clues.length + 1) continue;
      if (isDirect) direct++;
      clues.push(rng.next() < 0.5 ? clue : { left: right, right: left });
    }
    if (clues.length < level.unknowns) continue;
    // Later rounds: at least one clue must use the result of another (no circles at all).
    if (index >= 2 && clues.every((c) => shapesIn(c.left).includes("circle") || shapesIn(c.right).includes("circle"))) continue;

    // Question: unknowns only, using the hardest-to-find shape.
    const question = randomPan(rng, unknowns, index === 0 ? 2 : 2, index < 3 ? 3 : 4);
    if (shapesIn(question).length < Math.min(2, unknowns.length)) continue;
    const answer = panWeight(question, weights);
    if (answer > MAX_ANSWER) continue;
    // Not just a copy of one side of a clue.
    if (clues.some((c) => JSON.stringify(c.left) === JSON.stringify(question) || JSON.stringify(c.right) === JSON.stringify(question))) continue;

    const near = rng.shuffle([answer - 3, answer - 2, answer - 1, answer + 1, answer + 2, answer + 3]);
    const choices = new Set<number>([answer]);
    for (const c of near) if (c > 0 && choices.size < 4) choices.add(c);
    if (choices.size < 4) continue;
    return { index, weights, clues, question, answer, choices: [...choices].sort((a, b) => a - b), timeMs: level.timeMs };
  }
  throw new Error("Counterweight: no puzzle found");
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`counterweight:${seed}`);
  return Array.from({ length: ROUNDS }, (_, i) => makeRound(rng, i));
}

/*
 * Scoring:
 *   base   100 for the right answer
 *   speed  up to 600, over the round's time window (longer for harder rounds)
 *   combo  x1.0 .. x1.5 for consecutive right answers
 */
export const BASE_POINTS = 100;
export const SPEED_MAX = 600;
export const speedCurve = (round: Round): SpeedCurve => ({ max: SPEED_MAX, windowMs: round.timeMs, fastestMs: 2000, power: 2 });

export interface Answer extends RoundOutcome {
  pick: number | null;
  correct: boolean;
  base: number;
  bonus: number;
  multiplier: number;
}

export function scoreAnswer(round: Round, pick: number | null, elapsedMs: number, streak = 0): Answer {
  if (pick === null || pick !== round.answer) return { pick, correct: false, quality: 0, points: 0, base: 0, bonus: 0, multiplier: 1 };
  const bonus = speedBonus(elapsedMs, speedCurve(round));
  const multiplier = comboMultiplier(streak);
  return {
    pick,
    correct: true,
    quality: 0.25 + 0.75 * (bonus / SPEED_MAX),
    points: Math.round((BASE_POINTS + bonus) * multiplier),
    base: BASE_POINTS,
    bonus,
    multiplier,
  };
}

/** Shapes in a pan as a flat, display-ordered list. */
export function itemsOf(pan: Pan): Shape[] {
  const order: Shape[] = ["diamond", "triangle", "square", "circle"];
  return order.flatMap((k) => Array.from({ length: pan[k] ?? 0 }, () => k));
}
