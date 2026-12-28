import { type AccuracyCurve, judge, type Judged } from "@/games/kit/estimationScore";
import type { SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";

/**
 * Blend: a field of coloured dots flashes up. What percentage of the dots are violet?
 * Fields get bigger and quicker, the share creeps toward a coin flip, a third colour joins in,
 * dots cluster, and in some rounds violet dots are bigger or smaller than the rest (count, not area).
 */

export const ROUNDS = 8;
export const VIEW_W = 160;
export const VIEW_H = 100;

export type Colour = "violet" | "gold" | "teal";
export const COLOUR_HEX: Record<Colour, string> = { violet: "#8f63ff", gold: "#ffb21f", teal: "#2cc9bd" };

export interface Dot {
  x: number;
  y: number;
  r: number;
  c: Colour;
}

export interface Round {
  index: number;
  dots: Dot[];
  /** violet dots, as a whole percentage of all dots */
  percent: number;
  violet: number;
  showMs: number;
  colours: 2 | 3;
  clustered: boolean;
  /** violet dots drawn bigger (>1) or smaller (<1) than the others */
  violetScale: number;
}

interface Plan {
  n: number;
  showMs: number;
  colours: 2 | 3;
  clustered: boolean;
  violetScale: number;
  /** range for the violet share, percent */
  share: [number, number];
}

const PLAN: readonly Plan[] = [
  { n: 40, showMs: 2200, colours: 2, clustered: false, violetScale: 1, share: [15, 85] },
  { n: 60, showMs: 2000, colours: 2, clustered: false, violetScale: 1, share: [15, 85] },
  { n: 80, showMs: 1800, colours: 2, clustered: false, violetScale: 1, share: [25, 75] },
  { n: 100, showMs: 1700, colours: 2, clustered: true, violetScale: 1, share: [20, 80] },
  { n: 90, showMs: 1600, colours: 3, clustered: false, violetScale: 1, share: [15, 55] },
  { n: 120, showMs: 1500, colours: 2, clustered: false, violetScale: 1.45, share: [25, 60] },
  { n: 140, showMs: 1400, colours: 3, clustered: true, violetScale: 1, share: [15, 55] },
  { n: 160, showMs: 1200, colours: 2, clustered: false, violetScale: 0.7, share: [38, 62] },
];

/** The grid the dots are dealt on: columns, then rows. A few cells stay empty. */
export function gridFor(n: number): [cols: number, rows: number] {
  const cols = Math.ceil(Math.sqrt((n * VIEW_W) / VIEW_H) * 1.15);
  return [cols, Math.ceil((n * 1.15) / cols)];
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`blend:${seed}`);
  return PLAN.map((p, index) => {
    let percent: number;
    do percent = rng.int(p.share[0], p.share[1]);
    while (percent === 50 || percent % 25 === 0);
    let violet = Math.max(1, Math.round((p.n * percent) / 100));
    if (violet * 2 === p.n) violet += percent > 50 ? 1 : -1;
    const n = p.n;
    // Jittered grid cells, so no two dots overlap.
    const [cols, rows] = gridFor(n);
    const cw = (VIEW_W - 8) / cols;
    const ch = (VIEW_H - 8) / rows;
    const cells = rng.shuffle(Array.from({ length: cols * rows }, (_, k) => k)).slice(0, n);
    const base = Math.min(cw, ch) * 0.3;
    const pos = cells.map((k) => ({ x: 4 + ((k % cols) + 0.5 + rng.range(-0.18, 0.18)) * cw, y: 4 + (Math.floor(k / cols) + 0.5 + rng.range(-0.18, 0.18)) * ch }));
    // Clustered: violet dots favour one side of the field.
    let order = pos.map((_, k) => k);
    if (p.clustered) {
      const ang = rng.range(0, Math.PI * 2);
      const key = pos.map((q) => (q.x - VIEW_W / 2) * Math.cos(ang) + (q.y - VIEW_H / 2) * Math.sin(ang) + rng.range(-40, 40));
      order = order.sort((a, b) => key[a]! - key[b]!);
    } else order = rng.shuffle(order);
    const colourOf: Colour[] = new Array(n);
    order.forEach((k, rank) => {
      colourOf[k] = rank < violet ? "violet" : "gold";
    });
    if (p.colours === 3) {
      const others = rng.shuffle(order.slice(violet));
      others.slice(0, Math.round(others.length * rng.range(0.35, 0.6))).forEach((k) => (colourOf[k] = "teal"));
    }
    const dots = pos.map((q, k) => {
      const c = colourOf[k]!;
      const r = base * (c === "violet" ? p.violetScale : 1) * rng.range(0.85, 1.15);
      return { x: Math.round(q.x * 100) / 100, y: Math.round(q.y * 100) / 100, r: Math.round(r * 100) / 100, c };
    });
    return { index, dots, percent: Math.round((violet / n) * 100), violet, showMs: p.showMs, colours: p.colours, clustered: p.clustered, violetScale: p.violetScale };
  });
}

const CURVE: AccuracyCurve = { perfect: 1.5, zero: 18 };
export const SPEED: SpeedCurve = { max: 60, windowMs: 8000, fastestMs: 900, power: 1.5 };

export interface Guess extends Judged {
  guess: number;
  /** signed, percentage points */
  signed: number;
}

/** Exact share as a percentage with one decimal, which is what the guess is scored against. */
export const exactShare = (r: Round) => (r.violet / r.dots.length) * 100;

export function scoreGuess(r: Round, guess: number, ms: number, streak: number): Guess {
  const signed = guess - exactShare(r);
  return { ...judge(signed, CURVE, { streak, ms, speed: SPEED }), guess, signed: Math.round(signed * 10) / 10 };
}

/** Where each dot goes in the sorted reveal: violet first, column by column from the left. */
export function sortedLayout(r: Round): { x: number; y: number }[] {
  const n = r.dots.length;
  const rows = Math.max(4, Math.round(Math.sqrt((n * VIEW_H) / VIEW_W)));
  const cols = Math.ceil(n / rows);
  const cw = (VIEW_W - 16) / cols;
  const ch = (VIEW_H - 26) / rows;
  const rank: Colour[] = ["violet", "teal", "gold"];
  const idx = r.dots.map((_, k) => k).sort((a, b) => rank.indexOf(r.dots[a]!.c) - rank.indexOf(r.dots[b]!.c) || a - b);
  const out: { x: number; y: number }[] = new Array(n);
  idx.forEach((k, j) => {
    out[k] = { x: 8 + (Math.floor(j / rows) + 0.5) * cw, y: 5 + ((j % rows) + 0.5) * ch };
  });
  return out;
}
