import type { RoundOutcome } from "@/platform/types";
import { speedBonus } from "./scoring";

/*
 * Shared scoring for the logic puzzles (Sixes, Pixels, Gridlock, Codebreak, Bridges):
 *   200 for a solve
 *   + a game-specific skill bonus (par moves, guesses left), passed in as `bonus`
 *   + up to 300 for speed against the puzzle's par time
 *   − a cost per mistake (wrong digit, wrong pixel)
 * A solve never scores below 60. Giving up scores 0.
 */

export const SOLVE_BASE = 200;
export const SPEED_MAX = 300;

export interface PuzzleScore extends RoundOutcome {
  solved: boolean;
  ms: number;
  speed: number;
  bonus: number;
  mistakes: number;
  penalty: number;
}

export function scorePuzzle({
  solved,
  ms,
  parMs,
  mistakes = 0,
  mistakeCost = 40,
  bonus = 0,
  bonusMax = 0,
}: {
  solved: boolean;
  ms: number;
  parMs: number;
  mistakes?: number;
  mistakeCost?: number;
  bonus?: number;
  bonusMax?: number;
}): PuzzleScore {
  const safeMs = Number.isFinite(ms) ? Math.max(0, ms) : parMs;
  if (!solved) return { solved, ms: Math.round(safeMs), speed: 0, bonus: 0, mistakes, penalty: 0, points: 0, quality: 0 };
  const speed = speedBonus(safeMs, { max: SPEED_MAX, windowMs: parMs, fastestMs: Math.round(parMs * 0.12), power: 1.35 });
  const penalty = mistakes * mistakeCost;
  const points = Math.max(60, SOLVE_BASE + bonus + speed - penalty);
  const quality = Math.max(0.15, Math.min(1, (points - 60) / (SOLVE_BASE + bonusMax + SPEED_MAX * 0.6 - 60)));
  return { solved, ms: Math.round(safeMs), speed, bonus, mistakes, penalty, points, quality };
}

/** The "200 solved + 120 speed − 40 for mistakes" parts for PointsLine. */
export function scoreParts(r: PuzzleScore, bonusLabel?: string): string[] {
  const parts = [`${SOLVE_BASE} solved`];
  if (bonusLabel && r.bonus) parts.push(`${r.bonus} ${bonusLabel}`);
  // PointsLine joins parts with " + ", so the penalty rides on the last part.
  parts.push(`${r.speed} speed${r.penalty ? ` − ${r.penalty} for mistake${r.mistakes === 1 ? "" : "s"}` : ""}`);
  return parts;
}

export const formatTime = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
