import { createRng } from "./rng";

/** A run's score over time: [ms since start, score], sorted by time, starting at [0, 0]. */
export type Timeline = [number, number][];

/** Keep a run's timeline small enough to store: at most `max` points, always the first and last. */
export function compactTimeline(samples: readonly [number, number][], durationMs: number, finalScore: number, max = 40): Timeline {
  const pts: Timeline = [[0, 0]];
  for (const [t, v] of samples) {
    if (t < 0) continue;
    const last = pts[pts.length - 1]!;
    if (v === last[1]) continue;
    pts.push([Math.round(Math.min(t, durationMs)), v]);
  }
  const lastPt = pts[pts.length - 1]!;
  if (lastPt[1] !== finalScore) pts.push([Math.round(durationMs), finalScore]);
  else if (lastPt[0] < durationMs) pts.push([Math.round(durationMs), finalScore]);
  if (pts.length <= max) return pts;
  // Even thinning, keeping the ends.
  const out: Timeline = [];
  for (let i = 0; i < max; i++) out.push(pts[Math.round((i * (pts.length - 1)) / (max - 1))]!);
  return out;
}

/** Score at time t (step function: the score only changes when points land). */
export function valueAt(tl: Timeline, t: number): number {
  let v = 0;
  for (const [pt, pv] of tl) {
    if (pt > t) break;
    v = pv;
  }
  return v;
}

/**
 * A believable run for a ghost we only know the final score of: points land in uneven steps,
 * a little faster early on. Seeded, so the same ghost always plays the same way.
 */
export function syntheticTimeline(key: string, score: number, durationMs: number): Timeline {
  const rng = createRng(`tl:${key}`);
  const steps = 10 + rng.int(0, 8);
  const times = Array.from({ length: steps }, () => rng.range(0.03, 1)).sort((a, b) => a - b);
  const weights = times.map(() => rng.range(0.4, 1.6));
  const sum = weights.reduce((a, b) => a + b, 0);
  let acc = 0;
  const tl: Timeline = [[0, 0]];
  times.forEach((t, i) => {
    acc += weights[i]!;
    tl.push([Math.round(t ** 1.1 * durationMs), Math.round((score * acc) / sum)]);
  });
  tl[tl.length - 1] = [Math.round(durationMs), score];
  return tl;
}

export interface DuelStory {
  /** Times where the leader changed (you took or lost the lead). */
  swaps: { t: number; to: "you" | "ghost" }[];
  /** Your biggest lead and biggest deficit, with when they happened. */
  bestLead: { t: number; by: number } | null;
  worstGap: { t: number; by: number } | null;
}

/** Walks both runs side by side to find the moments that decided the duel. */
export function duelStory(you: Timeline, ghost: Timeline): DuelStory {
  const times = [...new Set([...you.map((p) => p[0]), ...ghost.map((p) => p[0])])].sort((a, b) => a - b);
  const swaps: DuelStory["swaps"] = [];
  let leader: "you" | "ghost" | null = null;
  let bestLead: DuelStory["bestLead"] = null;
  let worstGap: DuelStory["worstGap"] = null;
  for (const t of times) {
    const d = valueAt(you, t) - valueAt(ghost, t);
    const now: "you" | "ghost" | null = d > 0 ? "you" : d < 0 ? "ghost" : leader;
    if (now && now !== leader) {
      if (leader !== null || d !== 0) swaps.push({ t, to: now });
      leader = now;
    }
    if (d > 0 && (!bestLead || d > bestLead.by)) bestLead = { t, by: d };
    if (d < 0 && (!worstGap || -d > worstGap.by)) worstGap = { t, by: -d };
  }
  return { swaps, bestLead, worstGap };
}

export const fmtClock = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
