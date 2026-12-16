import { weekOf } from "./theme";
import type { GameResult } from "./types";

/**
 * Streaks: days in a row with at least one Daily challenge played.
 * Every calendar week (Monday to Sunday) comes with one streak freeze. If you miss a day and that
 * week's freeze is unused, it is spent automatically and the streak survives (the frozen day itself
 * doesn't add to the count). Everything is recomputed from results, so nothing can drift.
 */

export type DayState = "played" | "frozen" | "missed" | "today" | "future" | "before";

export interface StreakInfo {
  current: number;
  best: number;
  playedToday: boolean;
  /** This week's freeze is still unused. */
  freezeReady: boolean;
  /** Puzzle the freeze was spent on this week, if any. */
  freezeUsedOn: number | null;
  frozen: Set<number>;
  /** Streak is alive but today isn't played yet. */
  atRisk: boolean;
  dayState: (puzzle: number) => DayState;
}

export function playedPuzzles(results: readonly GameResult[]): Set<number> {
  return new Set(results.filter((r) => r.mode === "daily" && r.puzzle !== undefined).map((r) => r.puzzle!));
}

export function streakInfo(results: readonly GameResult[], today: number): StreakInfo {
  const played = playedPuzzles(results);
  const frozen = new Set<number>();
  const usedWeeks = new Set<number>();
  let streak = 0;
  let best = 0;
  for (let p = 1; p < today; p++) {
    if (played.has(p)) {
      streak++;
    } else if (streak > 0 && !usedWeeks.has(weekOf(p))) {
      usedWeeks.add(weekOf(p));
      frozen.add(p);
    } else {
      streak = 0;
    }
    best = Math.max(best, streak);
  }
  const playedToday = played.has(today);
  if (playedToday) streak++;
  best = Math.max(best, streak);
  const week = weekOf(today);
  const freezeUsedOn = [...frozen].find((p) => weekOf(p) === week) ?? null;
  return {
    current: streak,
    best,
    playedToday,
    freezeReady: freezeUsedOn === null,
    freezeUsedOn,
    frozen,
    atRisk: streak > 0 && !playedToday,
    dayState: (p) => (p < 1 ? "before" : p > today ? "future" : played.has(p) ? "played" : p === today ? "today" : frozen.has(p) ? "frozen" : "missed"),
  };
}

/** Streak lengths that get a celebration. */
export const MILESTONES = [3, 7, 14, 30, 50, 100, 200, 365] as const;
/** Milestones big enough for the full-screen celebration. */
export const BIG_MILESTONES = new Set([7, 30, 100, 365]);

export function nextMilestone(n: number): number {
  return MILESTONES.find((m) => m > n) ?? Math.ceil((n + 1) / 100) * 100;
}

/** How big the flame burns: 0 none, 1 (1-2 days), 2 (3-6), 3 (7-29), 4 (30-99), 5 (100+). */
export function flameLevel(n: number): 0 | 1 | 2 | 3 | 4 | 5 {
  return n <= 0 ? 0 : n < 3 ? 1 : n < 7 ? 2 : n < 30 ? 3 : n < 100 ? 4 : 5;
}

/** Hours and minutes until local midnight, for the "streak in danger" note. */
export function untilMidnight(now: Date): { h: number; m: number; ms: number } {
  const end = new Date(now);
  end.setHours(24, 0, 0, 0);
  const ms = end.getTime() - now.getTime();
  return { h: Math.floor(ms / 3_600_000), m: Math.floor((ms % 3_600_000) / 60_000), ms };
}
