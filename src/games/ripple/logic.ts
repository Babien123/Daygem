import { type AccuracyCurve, judge, type Judged } from "@/games/kit/estimationScore";
import type { SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";

/**
 * Ripple: a stone drops into a misty pond. You can only see the water through a few clear
 * patches, where the rings sweep past. Read the curve (and which patch they reach first) and tap
 * where the stone fell. Error is the distance to the true spot in board units ("metres").
 */

export const ROUNDS = 10;
export const ROUND_MS = 15_000;
export const VIEW_W = 120;
export const VIEW_H = 100;
/** ring speed, board units per second, and time between rings */
export const SPEED_UPS = 20;
export const PERIOD = 1.15;
export const MAX_R = 170;

export type Win = { kind: "rect"; x: number; y: number; w: number; h: number } | { kind: "circle"; cx: number; cy: number; r: number };

export interface Round {
  index: number;
  /** where the stone fell */
  x: number;
  y: number;
  windows: Win[];
}

type Spec = { kind: "rect"; w: [number, number]; h: [number, number] } | { kind: "circle"; r: [number, number] } | { kind: "vstrip"; w: number } | { kind: "hstrip"; h: number };

interface Plan {
  wins: Spec[];
  /** distance range from the stone to each window's nearest edge */
  dist: [number, number];
}

const PLAN: readonly Plan[] = [
  { wins: [{ kind: "rect", w: [36, 44], h: [28, 34] }], dist: [10, 16] },
  { wins: [{ kind: "circle", r: [16, 19] }], dist: [10, 18] },
  { wins: [{ kind: "vstrip", w: 15 }], dist: [16, 30] },
  { wins: [{ kind: "circle", r: [10, 12] }, { kind: "circle", r: [10, 12] }], dist: [12, 26] },
  { wins: [{ kind: "hstrip", h: 12 }], dist: [18, 32] },
  { wins: [{ kind: "circle", r: [12, 14] }], dist: [26, 40] },
  { wins: [{ kind: "vstrip", w: 10 }, { kind: "hstrip", h: 10 }], dist: [16, 34] },
  { wins: [{ kind: "circle", r: [7, 8.5] }, { kind: "circle", r: [7, 8.5] }, { kind: "circle", r: [7, 8.5] }], dist: [12, 34] },
  { wins: [{ kind: "rect", w: [20, 24], h: [13, 16] }], dist: [30, 44] },
  { wins: [{ kind: "circle", r: [7, 8] }, { kind: "circle", r: [7, 8] }], dist: [24, 40] },
];

const r2 = (v: number) => Math.round(v * 100) / 100;

/** Distance from (x, y) to the nearest point of a window (0 if inside). */
export function distTo(w: Win, x: number, y: number): number {
  if (w.kind === "circle") return Math.max(0, Math.hypot(x - w.cx, y - w.cy) - w.r);
  const dx = Math.max(w.x - x, 0, x - (w.x + w.w));
  const dy = Math.max(w.y - y, 0, y - (w.y + w.h));
  return Math.hypot(dx, dy);
}

const strip = (w: Win) => w.kind === "rect" && (w.w === VIEW_W || w.h === VIEW_H);

function overlaps(a: Win, b: Win): boolean {
  // Two strips may cross: that just makes a plus.
  if (strip(a) && strip(b)) return false;
  // Cheap conservative test on bounding boxes with a small gap.
  const box = (w: Win) => (w.kind === "circle" ? [w.cx - w.r, w.cy - w.r, w.cx + w.r, w.cy + w.r] : [w.x, w.y, w.x + w.w, w.y + w.h]);
  const [a0, a1, a2, a3] = box(a);
  const [b0, b1, b2, b3] = box(b);
  return a0! < b2! + 4 && b0! < a2! + 4 && a1! < b3! + 4 && b1! < a3! + 4;
}

function makeWin(spec: Spec, rng: Rng): Win {
  switch (spec.kind) {
    case "rect": {
      const w = rng.range(...spec.w);
      const h = rng.range(...spec.h);
      return { kind: "rect", x: r2(rng.range(4, VIEW_W - 4 - w)), y: r2(rng.range(4, VIEW_H - 4 - h)), w: r2(w), h: r2(h) };
    }
    case "circle": {
      const r = rng.range(...spec.r);
      return { kind: "circle", cx: r2(rng.range(4 + r, VIEW_W - 4 - r)), cy: r2(rng.range(4 + r, VIEW_H - 4 - r)), r: r2(r) };
    }
    case "vstrip":
      return { kind: "rect", x: r2(rng.range(4, VIEW_W - 4 - spec.w)), y: 0, w: spec.w, h: VIEW_H };
    case "hstrip":
      return { kind: "rect", x: 0, y: r2(rng.range(4, VIEW_H - 4 - spec.h)), w: VIEW_W, h: spec.h };
  }
}

function makeRound(index: number, p: Plan, rng: Rng): Round {
  let fallback: Round | null = null;
  for (let tries = 0; tries < 400; tries++) {
    const x = r2(rng.range(14, VIEW_W - 14));
    const y = r2(rng.range(14, VIEW_H - 14));
    const windows: Win[] = [];
    for (const spec of p.wins) {
      for (let k = 0; k < 40; k++) {
        const w = makeWin(spec, rng);
        const d = distTo(w, x, y);
        if (d >= p.dist[0] && d <= p.dist[1] && windows.every((o) => !overlaps(o, w))) {
          windows.push(w);
          break;
        }
      }
    }
    if (windows.length === p.wins.length) return { index, x, y, windows };
    if (!fallback && windows.length > 0) fallback = { index, x, y, windows };
  }
  return fallback ?? { index, x: 30, y: 50, windows: [{ kind: "rect", x: 60, y: 20, w: 30, h: 30 }] };
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`ripple:${seed}`);
  return PLAN.map((p, i) => makeRound(i, p, rng));
}

/** Radii of the rings alive at time t (seconds since the stone fell), newest first, with their age 0..1. */
export function rings(t: number): { r: number; age: number }[] {
  const out: { r: number; age: number }[] = [];
  if (t < 0) return out;
  const life = MAX_R / SPEED_UPS;
  for (let k = Math.floor(t / PERIOD); k >= 0; k--) {
    const age = t - k * PERIOD;
    if (age > life) break;
    out.push({ r: age * SPEED_UPS, age: age / life });
  }
  return out;
}

const CURVE: AccuracyCurve = { perfect: 2, zero: 24 };
export const SPEED: SpeedCurve = { max: 60, windowMs: 11_000, fastestMs: 2500, power: 1.5 };

export interface Mark extends Judged {
  at: [number, number] | null;
  off: number;
}

export function scoreMark(r: Round, at: [number, number] | null, ms: number, streak: number): Mark {
  if (at === null) return { ...judge(Infinity, CURVE, { streak }), at, off: 0 };
  const off = Math.hypot(at[0] - r.x, at[1] - r.y);
  return { ...judge(off, CURVE, { streak, ms, speed: SPEED }), at, off: r2(off) };
}
