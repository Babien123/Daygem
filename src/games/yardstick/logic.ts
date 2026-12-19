import { type AccuracyCurve, judge, type Judged } from "@/games/kit/estimationScore";
import type { SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";

/**
 * Yardstick: here's a line. Draw one the same length (or twice as long, or half) along a rail
 * that points another way. Later the reference hides once you start, and one has arrow fins
 * that fool the eye. Error is the % difference in length.
 */

export const ROUNDS = 8;
export const ROUND_MS = 15_000;
export const VIEW_W = 100;
export const VIEW_H = 100;
const M = 7;

export type Fins = "none" | "out" | "in";

export interface Round {
  index: number;
  /** reference segment */
  ax: number;
  ay: number;
  bx: number;
  by: number;
  /** reference length */
  len: number;
  /** your rail: anchor and direction (radians) */
  px: number;
  py: number;
  dir: number;
  /** rail length you can draw along */
  maxLen: number;
  /** target = len * mult */
  mult: number;
  multLabel: string;
  /** reference hides once you start drawing */
  hides: boolean;
  /** Müller-Lyer fins on the reference */
  fins: Fins;
}

const PLAN: readonly { mult: number; label: string; hides: boolean; fins: Fins; vertical?: boolean }[] = [
  { mult: 1, label: "the same length", hides: false, fins: "none", vertical: true },
  { mult: 1, label: "the same length", hides: false, fins: "none" },
  { mult: 2, label: "twice as long", hides: false, fins: "none" },
  { mult: 0.5, label: "half as long", hides: false, fins: "none" },
  { mult: 1, label: "the same length", hides: true, fins: "none" },
  { mult: 1.5, label: "1½ times as long", hides: false, fins: "none" },
  { mult: 1, label: "the same length", hides: false, fins: "out" },
  { mult: 2, label: "twice as long", hides: true, fins: "in" },
];

const inside = (x: number, y: number) => x >= M && x <= VIEW_W - M && y >= M && y <= VIEW_H - M;

function segDist(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number) {
  // Smallest distance between two segments, sampled (good enough for layout).
  let best = Infinity;
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const x = ax + (bx - ax) * t;
    const y = ay + (by - ay) * t;
    const ex = dx - cx;
    const ey = dy - cy;
    const l2 = ex * ex + ey * ey || 1;
    const u = Math.max(0, Math.min(1, ((x - cx) * ex + (y - cy) * ey) / l2));
    best = Math.min(best, Math.hypot(cx + ex * u - x, cy + ey * u - y));
  }
  return best;
}

function layout(rng: Rng, mult: number, vertical: boolean) {
  const lo = mult >= 2 ? 16 : mult >= 1.5 ? 20 : mult < 1 ? 40 : 26;
  const hi = mult >= 2 ? 26 : mult >= 1.5 ? 30 : mult < 1 ? 56 : 40;
  for (let tries = 0; tries < 200; tries++) {
    const len = rng.range(lo, hi);
    const a1 = vertical ? 0 : rng.range(0, Math.PI);
    const cx = rng.range(M, VIEW_W - M);
    const cy = rng.range(M, VIEW_H - M);
    const ax = cx - (Math.cos(a1) * len) / 2;
    const ay = cy - (Math.sin(a1) * len) / 2;
    const bx = cx + (Math.cos(a1) * len) / 2;
    const by = cy + (Math.sin(a1) * len) / 2;
    if (!inside(ax, ay) || !inside(bx, by)) continue;
    let dir = vertical ? -Math.PI / 2 : rng.range(0, Math.PI * 2);
    // Never (nearly) parallel to the reference.
    const rel = Math.abs((((dir - a1) % Math.PI) + Math.PI) % Math.PI);
    if (!vertical && (rel < 0.6 || rel > Math.PI - 0.6)) continue;
    const need = len * mult * 1.45;
    const px = rng.range(M, VIEW_W - M);
    const py = rng.range(M, VIEW_H - M);
    let maxLen = need;
    const ex = px + Math.cos(dir) * need;
    const ey = py + Math.sin(dir) * need;
    if (!inside(ex, ey)) continue;
    if (segDist(ax, ay, bx, by, px, py, ex, ey) < 12) continue;
    // Let the rail run on to the edge, so its end doesn't hint at the answer.
    while (inside(px + Math.cos(dir) * (maxLen + 2), py + Math.sin(dir) * (maxLen + 2)) && maxLen < need * 1.6) maxLen += 2;
    dir = Math.round(dir * 1000) / 1000;
    return { ax, ay, bx, by, len, px, py, dir, maxLen };
  }
  // Fallback: reference across the top, rail up from the bottom right.
  const len = Math.min(hi, 70 / (mult * 1.45));
  return { ax: 12, ay: 14, bx: 12 + len, by: 14, len, px: VIEW_W - 16, py: VIEW_H - 8, dir: -Math.PI / 2, maxLen: VIEW_H - 16 };
}

const r2 = (x: number) => Math.round(x * 100) / 100;

export function createRounds(seed: string): Round[] {
  const rng = createRng(`yardstick:${seed}`);
  return PLAN.map((p, index) => {
    const l = layout(rng, p.mult, !!p.vertical);
    return {
      index,
      ax: r2(l.ax),
      ay: r2(l.ay),
      bx: r2(l.bx),
      by: r2(l.by),
      len: r2(l.len),
      px: r2(l.px),
      py: r2(l.py),
      dir: l.dir,
      maxLen: r2(l.maxLen),
      mult: p.mult,
      multLabel: p.label,
      hides: p.hides,
      fins: p.fins,
    };
  });
}

export const target = (r: Round) => r.len * r.mult;

const CURVE: AccuracyCurve = { perfect: 1.5, zero: 20 };
export const SPEED: SpeedCurve = { max: 60, windowMs: 10_000, fastestMs: 1500, power: 1.5 };

export interface Draw extends Judged {
  drawn: number;
  /** signed % error, negative = too short */
  signed: number;
}

export function scoreDraw(r: Round, drawn: number, ms: number, streak: number): Draw {
  const signed = (drawn / target(r) - 1) * 100;
  return { ...judge(signed, CURVE, { streak, ms, speed: SPEED }), drawn, signed: Math.round(signed * 10) / 10 };
}
