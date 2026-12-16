import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Flinch: the panel is red. Wait. When it turns green, tap as fast as you can.
 * Tap early and that try scores nothing. The panel is only ever red or green.
 * Wait times come from the seed, so a daily is the same for everyone.
 */

export const TRIES = 5;
/** Taps quicker than this after green are anticipation, not reaction. Counted as too soon. */
export const ANTICIPATION_MS = 100;
/** Faster than this is treated as this, so the top is what a very fast human reaches. */
export const FASTEST_MS = 150;
/** No tap within this long after green is a miss. */
export const MISS_MS = 1500;

export interface Try {
  index: number;
  /** ms of red before green */
  waitMs: number;
}

export function createTries(seed: string): Try[] {
  const rng = createRng(`flinch:${seed}`);
  return Array.from({ length: TRIES }, (_, index) => {
    const waitMs = Math.round(rng.range(1500, 4200));
    return { index, waitMs };
  });
}

/*
 * Scoring per try:
 *   100 for any valid tap, plus up to 900 for speed: 900 x ((550 - t) / 400)^1.6, t floored at 150 ms
 *   200 ms ≈ 830, 250 ms ≈ 690, 300 ms ≈ 550, 400 ms ≈ 260, 550 ms and slower = 100
 */
export const BASE_POINTS = 100;
export const SPEED_POINTS = 900;

export type TryResult = RoundOutcome & { ms: number | null; kind: "hit" | "early" | "miss" };

export function scoreTap(ms: number | null): TryResult {
  if (ms === null) return { ms, kind: "miss", points: 0, quality: 0 };
  if (ms < ANTICIPATION_MS) return { ms, kind: "early", points: 0, quality: 0 };
  const t = Math.max(FASTEST_MS, ms);
  const speed = Math.max(0, Math.min(1, (550 - t) / 400)) ** 1.6;
  return { ms, kind: "hit", points: BASE_POINTS + Math.round(SPEED_POINTS * speed), quality: 0.2 + 0.8 * speed };
}

export const early = (): TryResult => ({ ms: null, kind: "early", points: 0, quality: 0 });

/** Average reaction over valid taps, or null. */
export function averageMs(results: readonly TryResult[]): number | null {
  const hits = results.filter((r) => r.kind === "hit" && r.ms !== null).map((r) => r.ms!);
  return hits.length ? Math.round(hits.reduce((a, b) => a + b, 0) / hits.length) : null;
}
