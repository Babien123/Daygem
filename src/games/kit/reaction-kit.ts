import type { RoundOutcome } from "@/platform/types";

/**
 * Helpers shared by the stream-style reaction games (Whack, Count Up, Arrows, Twins, Catch).
 */

/**
 * Keep the rounds handed to onFinish short: merge neighbours into at most `max` buckets.
 * Points are summed (so the total never changes), quality is averaged.
 */
export function compactRounds(rounds: readonly RoundOutcome[], max = 36): RoundOutcome[] {
  if (rounds.length <= max) return rounds.map(({ quality, points }) => ({ quality, points }));
  const out: RoundOutcome[] = [];
  const size = rounds.length / max;
  for (let i = 0; i < max; i++) {
    const part = rounds.slice(Math.floor(i * size), Math.floor((i + 1) * size));
    if (part.length === 0) continue;
    out.push({
      points: part.reduce((t, r) => t + r.points, 0),
      quality: part.reduce((t, r) => t + r.quality, 0) / part.length,
    });
  }
  return out;
}

export const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t));
