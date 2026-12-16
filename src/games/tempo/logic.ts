import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Tempo: four clicks count you in, then the sound stops. Keep tapping the beat for eight more.
 * Each tap is matched to the beat it was meant for; points fall off with every millisecond of drift.
 */

export const ROUNDS = 5;
export const COUNT_IN = 4;
export const TAP_BEATS = 8;
/** Within this, a tap is perfect. */
export const PERFECT_MS = 15;
/** At this error (and beyond) a tap scores nothing. */
export const ZERO_MS = 160;
export const BEAT_POINTS = 100;

export interface TempoRound {
  index: number;
  bpm: number;
}

/** Tempos spread from steady to brisk, in a seeded order, never two similar in a row. */
export function createRounds(seed: string): TempoRound[] {
  const rng = createRng(`tempo:${seed}`);
  const bands: [number, number][] = [[72, 84], [88, 100], [104, 116], [120, 132], [136, 150]];
  let order = rng.shuffle(bands);
  // Start somewhere comfortable: never open with the fastest band.
  if (order[0]![0] >= 136) order = [...order.slice(1), order[0]!];
  return order.map(([lo, hi], index) => ({ index, bpm: rng.int(lo, hi) }));
}

export const periodMs = (bpm: number) => 60_000 / bpm;

export interface BeatResult {
  /** signed ms: negative = early. null = no tap for this beat. */
  err: number | null;
  points: number;
}

export interface RoundResult extends RoundOutcome {
  beats: BeatResult[];
  /** mean signed error over hit beats, ms */
  meanErr: number | null;
  /** mean absolute error over hit beats, ms */
  meanAbs: number | null;
}

export function beatPoints(errMs: number): number {
  const e = Math.abs(errMs);
  if (e <= PERFECT_MS) return BEAT_POINTS;
  if (e >= ZERO_MS) return 0;
  return Math.round(BEAT_POINTS * (1 - (e - PERFECT_MS) / (ZERO_MS - PERFECT_MS)) ** 1.4);
}

/**
 * Match taps to beats. `beats` are the expected times (ms) of the tap beats, `taps` the tap times.
 * Each tap goes to the nearest beat within half a period; a beat keeps its first tap.
 */
export function scoreRound(beats: readonly number[], taps: readonly number[], period: number): RoundResult {
  const errs: (number | null)[] = beats.map(() => null);
  for (const t of taps) {
    let best = -1;
    let bestD = Infinity;
    beats.forEach((b, i) => {
      const d = Math.abs(t - b);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best >= 0 && bestD <= period / 2 && errs[best] === null) errs[best] = t - beats[best]!;
  }
  const beatsOut = errs.map((err) => ({ err, points: err === null ? 0 : beatPoints(err) }));
  const hit = errs.filter((e): e is number => e !== null);
  const points = beatsOut.reduce((a, b) => a + b.points, 0);
  return {
    beats: beatsOut,
    points,
    quality: points / (BEAT_POINTS * beats.length),
    meanErr: hit.length ? hit.reduce((a, b) => a + b, 0) / hit.length : null,
    meanAbs: hit.length ? hit.reduce((a, b) => a + Math.abs(b), 0) / hit.length : null,
  };
}

export function verdict(r: RoundResult): string {
  if (r.meanAbs === null) return "No beats tapped";
  const hit = r.beats.filter((b) => b.err !== null).length;
  if (hit < r.beats.length - 2) return "You lost the beat";
  if (r.meanAbs <= 20) return "Locked in";
  if (r.meanAbs <= 40) return "Tight";
  const drift = r.meanErr ?? 0;
  if (drift < -25) return "Rushing a little";
  if (drift > 25) return "Dragging a little";
  return "Loose but on it";
}
