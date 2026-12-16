import { comboMultiplier, speedBonus } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";

/*
 * Snap: targets pop up one at a time. Hit each before it vanishes. They get
 * smaller, and the last stretch of them drifts. The field is 100 x 62 units.
 */

export const FW = 100;
export const FH = 62;
export const TARGETS = 20;
export const LIFE_MS = 1500;

export interface Target {
  x: number;
  y: number;
  r: number;
  /** drift, units per second */
  vx: number;
  vy: number;
}

export function createTargets(seed: string): Target[] {
  const rng = createRng(`snap:${seed}`);
  const out: Target[] = [];
  let px = FW / 2;
  let py = FH / 2;
  for (let i = 0; i < TARGETS; i++) {
    const r = Math.max(3, 6.5 - i * 0.18);
    let x = 0;
    let y = 0;
    // Far enough from the last one that you have to move.
    for (let k = 0; k < 50; k++) {
      x = rng.range(r + 2, FW - r - 2);
      y = rng.range(r + 2, FH - r - 2);
      if (Math.hypot(x - px, y - py) > 28) break;
    }
    const moving = i >= 12;
    const a = rng.range(0, Math.PI * 2);
    const sp = moving ? rng.range(10, 18) : 0;
    out.push({ x, y, r, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp });
    px = x;
    py = y;
  }
  return out;
}

/** Where a target is after `ms`, bouncing off the field's edges. */
export function targetAt(t: Target, ms: number): [number, number] {
  const s = ms / 1000;
  const bounce = (p0: number, v: number, lo: number, hi: number) => {
    const span = hi - lo;
    if (span <= 0 || v === 0) return p0;
    let p = (p0 - lo + v * s) % (2 * span);
    if (p < 0) p += 2 * span;
    return lo + (p <= span ? p : 2 * span - p);
  };
  return [bounce(t.x, t.vx, t.r, FW - t.r), bounce(t.y, t.vy, t.r, FH - t.r)];
}

export interface Hit {
  ms: number | null;
  points: number;
  quality: number;
  base: number;
  speed: number;
  mult: number;
}

export const SPEED = { max: 100, windowMs: 1200, fastestMs: 220, power: 2 };

export function scoreHit(ms: number | null, streak: number): Hit {
  if (ms === null) return { ms, points: 0, quality: 0, base: 0, speed: 0, mult: 1 };
  const speed = speedBonus(ms, SPEED);
  const mult = comboMultiplier(streak);
  return { ms, base: 50, speed, mult, points: Math.round((50 + speed) * mult), quality: 0.3 + (0.7 * speed) / SPEED.max };
}
