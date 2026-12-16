import { comboMultiplier } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Pop: targets appear one after another and shrink away. Hit them before they vanish.
 * Positions, sizes and lifetimes come from the seed; later targets are smaller and quicker.
 */

export const TARGETS = 24;

export interface Target {
  index: number;
  /** centre, 0..100 of the board width / height */
  x: number;
  y: number;
  /** starting radius as % of board width */
  r: number;
  /** ms until it has shrunk to nothing */
  lifeMs: number;
}

export function createTargets(seed: string): Target[] {
  const rng = createRng(`pop:${seed}`);
  const out: Target[] = [];
  let prev = { x: 50, y: 50 };
  for (let i = 0; i < TARGETS; i++) {
    const t = i / (TARGETS - 1);
    const r = 7 - 3.2 * t;
    let x = 50;
    let y = 50;
    // Far enough from the last one that you have to move.
    for (let k = 0; k < 50; k++) {
      x = rng.range(r + 4, 100 - r - 4);
      y = rng.range(r + 6, 100 - r - 6);
      if (Math.hypot(x - prev.x, y - prev.y) > 22) break;
    }
    prev = { x, y };
    out.push({ index: i, x, y, r, lifeMs: Math.round(1900 - 900 * t) });
  }
  return out;
}

/*
 * Scoring per target: 50 for a hit, up to 150 more the sooner you hit it (by remaining life),
 * times the combo for hits in a row (x1.0 .. x1.5). A miss-click or a target that vanishes breaks the combo.
 */
export interface Hit extends RoundOutcome {
  hit: boolean;
  ms: number | null;
  multiplier: number;
}

export function scoreHit(target: Target, ms: number | null, streak: number): Hit {
  if (ms === null || ms > target.lifeMs) return { hit: false, ms: null, points: 0, quality: 0, multiplier: 1 };
  const left = 1 - ms / target.lifeMs;
  const multiplier = comboMultiplier(streak);
  return { hit: true, ms, points: Math.round((50 + 150 * left) * multiplier), quality: left, multiplier };
}
