import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Stack: a block slides across over the tower. Drop it. Whatever hangs over the edge is cut off,
 * so the tower narrows with every sloppy drop. Land it (almost) exactly for a perfect: no loss, and a bonus.
 * Miss the tower completely and it's over. The field is 100 units wide.
 */

export const FIELD = 100;
export const START_W = 46;
/** A drop within this many units of perfect counts as perfect (and snaps into place). */
export const PERFECT = 1.6;

export interface Level {
  /** units per second */
  speed: number;
  /** block enters from the left (true) or right */
  fromLeft: boolean;
}

export function createLevels(seed: string, count = 200): Level[] {
  const rng = createRng(`stack:${seed}`);
  return Array.from({ length: count }, (_, i) => ({
    speed: Math.min(150, 55 + i * 3.2) * rng.range(0.92, 1.08),
    fromLeft: rng.next() < 0.5,
  }));
}

/** Position of the moving block's left edge at time t (ms), bouncing between the field edges. */
export function slidePos(level: Level, width: number, tMs: number): number {
  const span = FIELD - width;
  const d = ((level.speed * tMs) / 1000) % (2 * span);
  const x = d <= span ? d : 2 * span - d;
  return level.fromLeft ? x : span - x;
}

export interface Drop {
  /** new block after cutting, null if it missed */
  kept: { x: number; w: number } | null;
  /** the piece that falls off, if any */
  cut: { x: number; w: number } | null;
  perfect: boolean;
}

export function drop(top: { x: number; w: number }, x: number, w: number): Drop {
  if (Math.abs(x - top.x) <= PERFECT) return { kept: { x: top.x, w: Math.min(w, top.w) }, cut: null, perfect: true };
  const left = Math.max(x, top.x);
  const right = Math.min(x + w, top.x + top.w);
  if (right <= left) return { kept: null, cut: { x, w }, perfect: false };
  const kept = { x: left, w: right - left };
  const cut = x < top.x ? { x, w: top.x - x } : { x: right, w: x + w - right };
  return { kept, cut, perfect: false };
}

export interface Placed extends RoundOutcome {
  perfect: boolean;
}

/** 10 per block placed, plus 15 per perfect drop times the run of perfects (capped at 5). */
export function scorePlace(perfect: boolean, perfectRun: number): Placed {
  const bonus = perfect ? 15 * Math.min(5, perfectRun) : 0;
  return { perfect, points: 10 + bonus, quality: perfect ? 1 : 0.5 };
}

/** A run of perfects grows the block back a little, as a reward. */
export const REGROW = 2;
