import { speedBonus } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";

/*
 * Tally: a starting number, then a stream of operations, one at a time.
 * Keep the running total in your head and type the result at the end.
 * Every intermediate total is a whole number from 1 to 99.
 */

export const ROUNDS = 6;

export type Op = { kind: "+" | "−" | "×" | "÷"; n: number };
export interface Chain {
  start: number;
  ops: Op[];
  /** ms each operation stays on screen */
  pace: number;
  answer: number;
}

export function apply(v: number, op: Op): number {
  switch (op.kind) {
    case "+":
      return v + op.n;
    case "−":
      return v - op.n;
    case "×":
      return v * op.n;
    case "÷":
      return v / op.n;
  }
}

export function createChains(seed: string): Chain[] {
  const rng = createRng(`tally:${seed}`);
  return Array.from({ length: ROUNDS }, (_, i) => {
    const steps = 4 + i;
    const pace = Math.max(1050, 1700 - i * 130);
    const start = rng.int(3, 20);
    let v = start;
    const ops: Op[] = [];
    while (ops.length < steps) {
      const options: Op[] = [];
      const add = rng.int(2, i < 2 ? 9 : 19);
      if (v + add <= 99) options.push({ kind: "+", n: add });
      const sub = rng.int(2, i < 2 ? 9 : 19);
      if (v - sub >= 1) options.push({ kind: "−", n: sub });
      if (i >= 1 && v * 2 <= 99 && v >= 3) options.push({ kind: "×", n: 2 });
      if (i >= 3 && v * 3 <= 99 && v >= 3) options.push({ kind: "×", n: 3 });
      if (i >= 2 && v % 2 === 0 && v >= 6) options.push({ kind: "÷", n: 2 });
      if (i >= 4 && v % 3 === 0 && v >= 9) options.push({ kind: "÷", n: 3 });
      // Don't repeat the same kind twice in a row when there's a choice.
      const last = ops[ops.length - 1];
      const fresh = options.filter((o) => !last || o.kind !== last.kind);
      const op = rng.pick(fresh.length ? fresh : options);
      v = apply(v, op);
      ops.push(op);
    }
    return { start, ops, pace, answer: v };
  });
}

export interface Answer {
  given: number | null;
  right: boolean;
  points: number;
  speed: number;
  quality: number;
}

export const SPEED = { max: 100, windowMs: 6000, fastestMs: 700, power: 1.5 };

/** 150 for the right total plus up to 100 for answering quickly. Longer chains pay a little more. */
export function scoreAnswer(c: Chain, given: number | null, ms: number): Answer {
  const right = given === c.answer;
  if (!right) return { given, right, points: 0, speed: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const points = 150 + speed + (c.ops.length - 4) * 20;
  return { given, right, points, speed, quality: 0.6 + speed / 250 };
}
