import { type AccuracyCurve, judge, type Judged } from "@/games/kit/estimationScore";
import type { SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";

/**
 * Lob: a ball is thrown from a tower. It vanishes part-way through its flight, its trail left
 * hanging in the air. Tap the ground where it will come down. Later throws come with wind, from
 * higher up, and onto slopes. Error is the horizontal distance to the true landing spot, in metres
 * (one board unit = one metre). All physics is plain projectile motion in board units and seconds.
 */

export const ROUNDS = 8;
export const AIM_MS = 9000;
export const READY_MS = 650;
export const VIEW_W = 160;
export const VIEW_H = 90;
export const G = 70;

export interface Round {
  index: number;
  /** launch point (always on the left; the view may mirror it) */
  x0: number;
  y0: number;
  vx: number;
  /** upward speed */
  vy: number;
  /** wind: horizontal acceleration, + pushes right */
  ax: number;
  /** ground: y = groundY + slope * (x - 80), for x past the tower */
  groundY: number;
  slope: number;
  /** share of the flight time that is shown */
  shown: number;
  /** flight time in seconds and where it lands */
  flight: number;
  landX: number;
  landY: number;
  flip: boolean;
}

interface Plan {
  shown: number;
  tower: [number, number];
  wind: boolean;
  slope: boolean;
}

const PLAN: readonly Plan[] = [
  { shown: 0.58, tower: [6, 10], wind: false, slope: false },
  { shown: 0.5, tower: [6, 14], wind: false, slope: false },
  { shown: 0.48, tower: [26, 36], wind: false, slope: false },
  { shown: 0.5, tower: [8, 16], wind: true, slope: false },
  { shown: 0.45, tower: [8, 16], wind: false, slope: true },
  { shown: 0.4, tower: [10, 24], wind: false, slope: false },
  { shown: 0.42, tower: [22, 34], wind: true, slope: false },
  { shown: 0.36, tower: [10, 20], wind: true, slope: true },
];

const r2 = (v: number) => Math.round(v * 100) / 100;
const r3 = (v: number) => Math.round(v * 1000) / 1000;

export function groundAt(r: Pick<Round, "groundY" | "slope">, x: number): number {
  return r.groundY + r.slope * (x - 80);
}

export function posAt(r: Pick<Round, "x0" | "y0" | "vx" | "vy" | "ax">, t: number): [number, number] {
  return [r.x0 + r.vx * t + 0.5 * r.ax * t * t, r.y0 - r.vy * t + 0.5 * G * t * t];
}

/** First time the falling ball meets the ground (after leaving the tower), by stepping then bisecting. */
export function landing(r: Pick<Round, "x0" | "y0" | "vx" | "vy" | "ax" | "groundY" | "slope">): number {
  const below = (t: number) => {
    const [x, y] = posAt(r, t);
    return y - groundAt(r, x);
  };
  const apex = r.vy / G;
  let a = apex;
  let b = apex;
  for (let i = 0; i < 2000; i++) {
    b = a + 0.01;
    if (below(b) >= 0) break;
    a = b;
  }
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    if (below(m) >= 0) b = m;
    else a = m;
  }
  return (a + b) / 2;
}

function makeRound(index: number, p: Plan, rng: Rng): Round {
  let best: Round | null = null;
  for (let tries = 0; tries < 200; tries++) {
    const x0 = rng.range(12, 20);
    const groundY = rng.range(76, 82);
    const slope = p.slope ? (rng.next() < 0.5 ? -1 : 1) * rng.range(0.16, 0.3) : 0;
    const towerTop = groundAt({ groundY, slope }, x0) - rng.range(p.tower[0], p.tower[1]);
    const ax = p.wind ? (rng.next() < 0.5 ? -1 : 1) * rng.range(14, 30) : 0;
    const vx = rng.range(38, 72);
    const vy = rng.range(40, 78);
    const base = { x0, y0: towerTop, vx, vy, ax, groundY, slope };
    const apexY = towerTop - (vy * vy) / (2 * G);
    if (apexY < 8) continue;
    const flight = landing(base);
    const [landX, landY] = posAt(base, flight);
    const ok = landX > x0 + 45 && landX < VIEW_W - 10 && flight > 1.1 && flight < 2.6 && landY < VIEW_H - 3;
    const round: Round = { index, ...base, x0: r2(x0), y0: r2(towerTop), vx: r2(vx), vy: r2(vy), ax: r2(ax), groundY: r2(groundY), slope: r3(slope), shown: p.shown, flight: 0, landX: 0, landY: 0, flip: false };
    if (!ok) continue;
    // Recompute from the rounded numbers so the view and the answer agree exactly.
    const t = landing(round);
    const [lx, ly] = posAt(round, t);
    best = { ...round, flight: r3(t), landX: r2(lx), landY: r2(ly), flip: rng.next() < 0.5 };
    break;
  }
  if (best) return best;
  // Safe fallback: a gentle throw that always lands in range.
  const fb = { index, x0: 16, y0: 66, vx: 50, vy: 55, ax: 0, groundY: 80, slope: 0, shown: p.shown, flight: 0, landX: 0, landY: 0, flip: false };
  const t = landing(fb);
  const [lx, ly] = posAt(fb, t);
  return { ...fb, flight: r3(t), landX: r2(lx), landY: r2(ly) };
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`lob:${seed}`);
  return PLAN.map((p, i) => makeRound(i, p, rng));
}

const CURVE: AccuracyCurve = { perfect: 1.5, zero: 20 };
export const SPEED: SpeedCurve = { max: 60, windowMs: 6000, fastestMs: 900, power: 1.5 };

export interface Mark extends Judged {
  /** where you tapped, x in unflipped board units (null = time ran out) */
  at: number | null;
  /** signed metres, + = past the landing spot */
  signed: number;
}

export function scoreMark(r: Round, at: number | null, ms: number, streak: number): Mark {
  if (at === null) return { ...judge(Infinity, CURVE, { streak }), at, signed: 0 };
  const signed = at - r.landX;
  return { ...judge(signed, CURVE, { streak, ms, speed: SPEED }), at, signed: r2(signed) };
}
