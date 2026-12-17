import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Split: two lanes, one for each thumb. A light lands in a lane: hit that lane.
 * After the first stretch the rule flips now and then (MIRROR: hit the other lane),
 * and later some signals light both lanes at once (hit both).
 */

export type Lane = "left" | "right";
export type Side = Lane | "both";

export const SIGNALS = 40;
/** Signals before the first MIRROR. */
const CALM = 8;
/** "both" signals only appear from here on. */
const BOTH_FROM = 16;

export interface Signal {
  index: number;
  side: Side;
  /** MIRROR rule in force: single lights mean the other lane. */
  mirror: boolean;
  /** The rule changed with this signal (show the banner). */
  flip: boolean;
  /** Pause before the light, ms. Seeded so everyone gets the same rhythm. */
  gapMs: number;
  /** How long the light stays, ms. */
  windowMs: number;
}

export function createSignals(seed: string): Signal[] {
  const rng = createRng(`split:${seed}`);
  const out: Signal[] = [];
  let mirror = false;
  let nextFlip = CALM + rng.int(0, 2);
  for (let index = 0; index < SIGNALS; index++) {
    let flip = false;
    if (index === nextFlip) {
      mirror = !mirror;
      flip = true;
      nextFlip = index + rng.int(5, 8);
    }
    let side: Side = rng.next() < 0.5 ? "left" : "right";
    if (index >= BOTH_FROM && !flip && rng.next() < 0.16) side = "both";
    // Never three of the same single lane in a row: that's guessing, not reacting.
    const a = out[index - 1]?.side;
    const b = out[index - 2]?.side;
    if (side !== "both" && a === side && b === side) side = side === "left" ? "right" : "left";
    const t = index / (SIGNALS - 1);
    // A rule flip gets a longer pause so the banner can be read.
    const gapMs = Math.round((flip ? 1300 : 0) + rng.range(420, 1050) - t * 180);
    const windowMs = Math.round(1300 - t * 500 + (side === "both" ? 250 : 0));
    out.push({ index, side, mirror, flip, gapMs, windowMs });
  }
  return out;
}

/** The lanes the player must hit for this signal. */
export function expectedLanes(s: Signal): Lane[] {
  if (s.side === "both") return ["left", "right"];
  if (!s.mirror) return [s.side];
  return [s.side === "left" ? "right" : "left"];
}

export const SPEED: SpeedCurve = { max: 40, windowMs: 1100, fastestMs: 220, power: 1.4 };

export type HitKind = "hit" | "wrong" | "miss";

export interface Hit extends RoundOutcome {
  kind: HitKind;
  ms: number;
}

export function scoreHit(kind: HitKind, ms: number, streak: number): Hit {
  if (kind !== "hit") return { kind, ms, points: 0, quality: 0 };
  return { kind, ms, points: Math.round((20 + speedBonus(ms, SPEED)) * comboMultiplier(streak)), quality: 1 - Math.min(1, ms / 1200) };
}
