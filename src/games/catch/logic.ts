import { lerp } from "@/games/kit/reaction-kit";
import { comboMultiplier } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Catch: three lanes, things fall. Tap a lane to jump your catcher there. Catch gems, dodge rocks.
 * 40 seconds; everything falls faster as it goes, and late on gems and rocks arrive side by side.
 * The schedule is built by arrival time, so there is always a safe lane to be in.
 */

export const DURATION_MS = 40_000;
export const LANES = 3;
export const LIVES = 3;
/** Where the catcher sits, as a fraction of the field height. */
export const CATCH_Y = 0.84;

export type Kind = "gem" | "gold" | "rock";

export interface Drop {
  index: number;
  lane: number;
  kind: Kind;
  /** ms after the start when it appears at the top */
  atMs: number;
  /** ms to fall from the top to the catcher line */
  fallMs: number;
  /** atMs + fallMs */
  arriveMs: number;
}

export function createDrops(seed: string): Drop[] {
  const rng = createRng(`catch:${seed}`);
  const out: Omit<Drop, "index">[] = [];
  let arrive = 2300;
  let lastLane = 1;
  while (arrive < DURATION_MS - 300) {
    const p = arrive / DURATION_MS;
    const fallMs = Math.round(lerp(2100, 1050, p));
    const pair = p > 0.25 && rng.next() < lerp(0.2, 0.5, (p - 0.25) / 0.75);
    if (pair) {
      // A gem and a rock land together in different lanes: grab one, dodge the other.
      const lanes = rng.shuffle([0, 1, 2]);
      const gem: Kind = rng.next() < 0.12 ? "gold" : "gem";
      out.push({ lane: lanes[0]!, kind: gem, atMs: arrive - fallMs, fallMs, arriveMs: arrive });
      out.push({ lane: lanes[1]!, kind: "rock", atMs: arrive - fallMs, fallMs, arriveMs: arrive });
      lastLane = lanes[0]!;
    } else {
      let kind: Kind = rng.next() < lerp(0.18, 0.34, p) ? "rock" : rng.next() < 0.08 ? "gold" : "gem";
      if (arrive < 4500) kind = "gem";
      // Gems tend to jump lanes, so you have to move.
      const lane = kind === "rock" ? rng.int(0, 2) : rng.next() < 0.75 ? (lastLane + rng.int(1, 2)) % 3 : lastLane;
      out.push({ lane, kind, atMs: arrive - fallMs, fallMs, arriveMs: arrive });
      if (kind !== "rock") lastLane = lane;
    }
    arrive += lerp(720, 380, p) * rng.range(0.85, 1.2) * (pair ? 1.25 : 1);
  }
  return out
    .map((d) => ({ ...d, atMs: Math.round(d.atMs), arriveMs: Math.round(d.arriveMs) }))
    .sort((a, b) => a.atMs - b.atMs || a.lane - b.lane)
    .map((d, index) => ({ ...d, index }));
}

export const GEM_POINTS = 60;
export const GOLD_POINTS = 200;

export type Outcome = "caught" | "missed" | "crash";
export interface Catch extends RoundOutcome {
  kind: Kind;
  outcome: Outcome;
}

/** Resolve a drop as it reaches the catcher line. */
export function scoreDrop(kind: Kind, caught: boolean, streak: number): Catch {
  if (kind === "rock") return { kind, outcome: caught ? "crash" : "missed", points: 0, quality: caught ? 0 : 1 };
  if (!caught) return { kind, outcome: "missed", points: 0, quality: 0 };
  const base = kind === "gold" ? GOLD_POINTS : GEM_POINTS;
  return { kind, outcome: "caught", points: Math.round(base * comboMultiplier(streak)), quality: 1 };
}
