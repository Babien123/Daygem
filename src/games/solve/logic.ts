import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Solve: find x, fast. 3x + 4 = 19. A 60 second sprint through equations that climb from one step
 * (x + 7 = 12) to two steps (4x − 3 = 25), brackets and division (3(x + 2) = 27, x ÷ 4 + 3 = 8),
 * and finally x on both sides (5x + 2 = 3x + 14). Every answer is a whole number; only Hard has
 * negative answers.
 */

export const TIME_BY: Record<DifficultyId, number> = { easy: 75_000, normal: 60_000, hard: 60_000 };
const SPEED: SpeedCurve = { max: 80, windowMs: 14_000, fastestMs: 1500, power: 1.5 };

export interface Equation {
  /** Pieces around each x: "3", " + 4 = 19" for 3x + 4 = 19. */
  parts: string[];
  x: number;
  tier: number;
  /** The equation with x filled in, for the check line: "3 × 5 + 4 = 19". */
  check: string;
}

const sub = (v: number) => (v < 0 ? `(${v})` : String(v));
const signed = (n: number) => (n < 0 ? ` − ${-n}` : ` + ${n}`);

function make(rng: Rng, tier: number, neg: boolean): Equation {
  const x = neg && rng.next() < 0.45 ? -rng.int(1, 12) : rng.int(neg ? 2 : 1, tier === 0 ? 20 : 15);
  const a = rng.int(2, tier >= 2 ? 9 : 12);
  const b = rng.int(1, 20);
  const X = sub(x);
  switch (tier) {
    case 0: {
      const k = rng.int(0, 2);
      if (k === 0) return { parts: ["", ` + ${b} = ${x + b}`], x, tier, check: `${X} + ${b} = ${x + b}` };
      if (k === 1) return { parts: ["", ` − ${b} = ${x - b}`], x, tier, check: `${X} − ${b} = ${x - b}` };
      return { parts: [`${a}`, ` = ${a * x}`], x, tier, check: `${a} × ${X} = ${a * x}` };
    }
    case 1: {
      const c = rng.next() < 0.5 ? b : -b;
      return { parts: [`${a}`, `${signed(c)} = ${a * x + c}`], x, tier, check: `${a} × ${X}${signed(c)} = ${a * x + c}` };
    }
    case 2: {
      const k = rng.int(0, 2);
      if (k === 0) {
        // x ÷ a + b = c, with x a multiple of a.
        const m = (neg && rng.next() < 0.4 ? -1 : 1) * rng.int(1, 6) * a;
        const q = m / a;
        return { parts: ["", ` ÷ ${a}${signed(b)} = ${q + b}`], x: m, tier, check: `${sub(m)} ÷ ${a}${signed(b)} = ${q + b}` };
      }
      const c = rng.int(1, 9) * (k === 2 ? -1 : 1);
      return { parts: [`${a}(`, `${signed(c)}) = ${a * (x + c)}`], x, tier, check: `${a} × (${X}${signed(c)}) = ${a * (x + c)}` };
    }
    default: {
      const k = rng.int(0, 1);
      if (k === 0) {
        // ax + b = cx + d with a > c.
        const c = rng.int(1, a - 1);
        const d = a * x + b - c * x;
        const cx = c === 1 ? "" : `${c}`;
        return { parts: [`${a}`, ` + ${b} = ${cx}`, `${signed(d)}`].map((p, i) => (i === 2 && d === 0 ? "" : p)), x, tier, check: `${a} × ${X} + ${b} = ${c === 1 ? "" : `${c} × `}${X}${d === 0 ? "" : signed(d)}` };
      }
      // (x + b) ÷ a = q
      const q = rng.int(neg ? -5 : 1, 9) || 2;
      const m = q * a - b;
      return { parts: ["(", ` + ${b}) ÷ ${a} = ${q}`], x: m, tier, check: `(${sub(m)} + ${b}) ÷ ${a} = ${q}` };
    }
  }
}

function tierAt(i: number, d: DifficultyId): number {
  if (d === "easy") return Math.min(2, Math.floor(i / 4));
  if (d === "hard") return Math.min(3, 1 + Math.floor(i / 3));
  return Math.min(3, Math.floor(i / 3));
}

export function createEquations(seed: string, difficulty: DifficultyId = "normal", count = 50): Equation[] {
  const rng = createRng(`solve:${seed}:${difficulty}`);
  const out: Equation[] = [];
  while (out.length < count) {
    const tier = tierAt(out.length, difficulty);
    const neg = difficulty === "hard" && tier >= 2;
    const raw = make(rng, tier, neg);
    // Normal and Easy never show a negative number anywhere.
    if (!neg && raw.parts.some((p) => p.includes("-"))) continue;
    const e = { ...raw, parts: raw.parts.map((p) => p.replace(/-(\d)/g, "−$1")), check: raw.check.replace(/-(\d)/g, "−$1") };
    // Normal and Easy keep answers positive and under 100; no repeats back to back.
    if (!neg && (e.x <= 0 || e.x > 99)) continue;
    if (Math.abs(e.x) > 99 || e.x === 0) continue;
    if (out.length && out[out.length - 1]!.x === e.x) continue;
    out.push(e);
  }
  return out;
}

export interface Answer extends RoundOutcome {
  right: boolean;
  given: number | null;
  speed: number;
  multiplier: number;
  base: number;
}

export function scoreAnswer(e: Equation, given: number | null, ms: number, streak: number): Answer {
  const right = given === e.x;
  const base = 60 + 20 * e.tier;
  if (!right) return { right, given, speed: 0, multiplier: 1, base, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { right, given, speed, multiplier, base, points: Math.round((base + speed) * multiplier), quality: 1 };
}

/** The equation as plain text with x, for tests and screen readers: "3x + 4 = 19". */
export function asText(e: Equation): string {
  return e.parts.join("x");
}
