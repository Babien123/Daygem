import { dateKeyOf, puzzleNumberFor } from "@/platform/daily";

/** Pure checks the server applies to daily attempts. No database, so they are easy to test. */

/** UTC-12 to UTC+14, in minutes east of UTC. */
export const isValidTzOffset = (m: unknown): m is number => typeof m === "number" && Number.isInteger(m) && m >= -720 && m <= 840;

/** Today's puzzle number for a player whose clock is `tzOffset` minutes east of UTC. */
export function puzzleForOffset(now: Date, tzOffset: number): number {
  const local = new Date(now.getTime() + tzOffset * 60_000);
  // dateKeyOf reads local getters; build the key from UTC fields of the shifted time instead.
  const key = `${local.getUTCFullYear()}-${String(local.getUTCMonth() + 1).padStart(2, "0")}-${String(local.getUTCDate()).padStart(2, "0")}`;
  return puzzleNumberFor(key);
}

/** The puzzle numbers that are "today" somewhere on Earth right now. */
export function livePuzzles(now: Date): number[] {
  return [...new Set([puzzleForOffset(now, -720), puzzleForOffset(now, 840)])];
}

export interface FinishClaim {
  score: number;
  durationMs: number;
  rounds: unknown;
}

export type Verdict = { status: "counted" } | { status: "flagged" | "review"; reason: string };

export const MIN_DURATION_MS = 1_500;
export const MAX_SCORE = 10_000_000;
/** Allowed difference between the game's own timer and the server's clock (network, countdown). */
const CLOCK_SLACK_MS = 5_000;

/** Shape errors are rejected outright (400); implausible results are kept but flagged. */
export function claimError(c: Partial<FinishClaim>): string | null {
  if (typeof c.score !== "number" || !Number.isFinite(c.score) || c.score < 0) return "bad-score";
  if (typeof c.durationMs !== "number" || !Number.isFinite(c.durationMs) || c.durationMs < 0) return "bad-duration";
  if (!Array.isArray(c.rounds) || c.rounds.length > 500) return "bad-rounds";
  return null;
}

export function judge(c: FinishClaim, serverElapsedMs: number): Verdict {
  if (c.score > MAX_SCORE) return { status: "flagged", reason: "score-too-high" };
  if (c.durationMs > serverElapsedMs + CLOCK_SLACK_MS) return { status: "flagged", reason: "clock-mismatch" };
  if (serverElapsedMs > MAX_RUN_MS) return { status: "flagged", reason: "expired" };
  if (c.durationMs < MIN_DURATION_MS) return { status: "flagged", reason: "too-fast" };
  return { status: "counted" };
}

/** How a game's counted dailies usually look (last 60 days). */
export interface GameStats {
  n: number;
  median: number;
  p99: number;
  /** 1st percentile of run time, ms. */
  fastMs: number;
}

/** Below this many earlier results the statistics are too thin to judge anyone. */
export const MIN_STATS = 20;
/** Until then (a new game, or a rarely played difficulty) only scores no game gives are held. */
export const THIN_MAX_SCORE = 50_000;
/** A run finished this long after it started doesn't count: its day is over. */
export const MAX_RUN_MS = 6 * 3_600_000;

/**
 * Anti-cheat, second line. Generous on purpose: with unlimited tries good players pull away from the
 * crowd, and the admin can take a score off afterwards. A result far outside what everyone else gets is held for review (shown
 * to the player as usual, but kept off leaderboards and leagues until the admin approves it).
 */
export function outlierReason(score: number, durationMs: number, st: GameStats | null): string | null {
  if (!st || st.n < MIN_STATS) return score > THIN_MAX_SCORE ? "score-outlier" : null;
  if (score > Math.max(st.p99 * 3, st.median * 8) && score > st.median + 200) return "score-outlier";
  // Losing early is fast too: only a fast run with a good score is odd.
  if (score > st.median && st.fastMs > 0 && durationMs < st.fastMs * 0.5) return "time-outlier";
  return null;
}

export { dateKeyOf };
