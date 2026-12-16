import { comboMultiplier, speedBonus } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";

/*
 * Weigh In: two quantities side by side. Tap the bigger one. No working out
 * on paper: products, fractions, percentages and powers, closer and closer.
 * Values are exact rationals (num/den) so comparisons never round wrong.
 */

export const ROUNDS = 15;
export const ROUND_MS = 7000;

export interface Side {
  label: string;
  num: number;
  den: number;
}
export interface Pair {
  left: Side;
  right: Side;
  /** 0 = left is bigger, 1 = right */
  bigger: 0 | 1;
}

const int = (n: number): Side => ({ label: String(n), num: n, den: 1 });
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));

/** How close the two sides may be, as a fraction of the larger: shrinks as rounds go on. */
const closeness = (i: number) => Math.max(0.02, 0.14 - i * 0.008);

function makeProduct(rng: Rng, i: number): [Side, Side] {
  const a = rng.int(6, 19 + i);
  const b = rng.int(3, 12 + Math.floor(i / 2));
  const v = a * b;
  const c = v + (rng.next() < 0.5 ? -1 : 1) * Math.max(1, Math.round(v * rng.range(0.3, 1) * closeness(i)));
  return [{ label: `${a} × ${b}`, num: v, den: 1 }, int(c)];
}
function makeFractions(rng: Rng, i: number): [Side, Side] {
  for (let tries = 0; ; tries++) {
    const q = rng.int(3, 12);
    const s = rng.int(3, 12);
    const p = rng.int(1, q - 1);
    const r = rng.int(1, s - 1);
    if (q === s || gcd(p, q) !== 1 || gcd(r, s) !== 1) continue;
    const d = Math.abs(p / q - r / s);
    if (d === 0 || (d > closeness(i) * 1.5 && tries < 400) || d < 0.01) continue;
    return [{ label: `${p}/${q}`, num: p, den: q }, { label: `${r}/${s}`, num: r, den: s }];
  }
}
function makePercent(rng: Rng, i: number): [Side, Side] {
  const pct = rng.pick([5, 10, 15, 20, 25, 30, 40, 45, 60, 75]);
  const of = rng.int(2, 24) * 10;
  const v = (pct * of) / 100;
  // A whole number near the true value (which may itself be fractional, like 37.5).
  const delta = Math.max(1, Math.round(v * rng.range(0.3, 1) * closeness(i) * 1.6));
  let c = rng.next() < 0.5 ? Math.floor(v) - delta + 1 : Math.ceil(v) + delta - 1;
  if (c === v) c += 1;
  if (c <= 0) c = Math.ceil(v) + 1;
  return [{ label: `${pct}% of ${of}`, num: pct * of, den: 100 }, int(c)];
}
function makeSumVsProduct(rng: Rng, i: number): [Side, Side] {
  for (let tries = 0; ; tries++) {
    const a = rng.int(11, 60);
    const b = rng.int(11, 60);
    const c = rng.int(11, 60);
    const sum = a + b + c;
    const d = rng.int(4, 12);
    const e = Math.round(sum / d) + rng.int(-1, 1);
    if (e < 2 || d * e === sum) continue;
    if (Math.abs(d * e - sum) / sum > closeness(i) * 1.5 && tries < 400) continue;
    return [{ label: `${a} + ${b} + ${c}`, num: sum, den: 1 }, { label: `${d} × ${e}`, num: d * e, den: 1 }];
  }
}
function makeSquare(rng: Rng, i: number): [Side, Side] {
  for (let tries = 0; ; tries++) {
    const n = rng.int(11, 25);
    const sq = n * n;
    const a = rng.int(n - 6, n - 2);
    const b = Math.round(sq / a) + rng.int(-1, 1);
    if (a * b === sq || (Math.abs(a * b - sq) / sq > closeness(i) * 1.5 && tries < 400)) continue;
    return [{ label: `${n}²`, num: sq, den: 1 }, { label: `${a} × ${b}`, num: a * b, den: 1 }];
  }
}

export function createPairs(seed: string): Pair[] {
  const rng = createRng(`weighin:${seed}`);
  const kinds = [makeProduct, makeFractions, makePercent, makeSumVsProduct, makeSquare];
  return Array.from({ length: ROUNDS }, (_, i) => {
    const make = i < 3 ? rng.pick([makeProduct, makePercent]) : rng.pick(kinds);
    let [a, b] = make(rng, i);
    if (rng.next() < 0.5) [a, b] = [b, a];
    const bigger = a.num * b.den > b.num * a.den ? 0 : 1;
    return { left: a, right: b, bigger };
  });
}

export interface Answer {
  right: boolean;
  points: number;
  speed: number;
  mult: number;
  quality: number;
}

export const SPEED = { max: 100, windowMs: 6000, fastestMs: 600, power: 1.5 };

export function scoreAnswer(right: boolean, ms: number, streak: number): Answer {
  if (!right) return { right, points: 0, speed: 0, mult: 1, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const mult = comboMultiplier(streak);
  return { right, speed, mult, points: Math.round((100 + speed) * mult), quality: 0.5 + speed / 200 };
}

export const valueText = (s: Side) => (s.den === 1 ? String(s.num) : Number.isInteger(s.num / s.den) ? String(s.num / s.den) : (s.num / s.den).toFixed(3).replace(/0+$/, ""));
