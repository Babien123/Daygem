import { weekOf } from "./theme";
import type { GameResult } from "./types";

/**
 * Streaks: days in a row with at least one Daily challenge played.
 * Every calendar week (Monday to Sunday) comes with one streak freeze. If you miss a day and that
 * week's freeze is unused, it is spent automatically and the streak survives (the frozen day itself
 * doesn't add to the count).
 * A missed day can also be caught up the day after, once per calendar week (the week of the missed
 * day): play any one of yesterday's games and that day counts as played. That saves a streak the
 * freeze couldn't, or gives back a freeze that was just spent.
 * Everything is recomputed from results, so nothing can drift.
 */

export type DayState = "played" | "frozen" | "missed" | "today" | "future" | "before";

/** Yesterday was missed and can still be caught up today. */
export interface Rescue {
  /** Yesterday's puzzle number. */
  puzzle: number;
  /** "lost": the streak is gone unless you catch up. "frozen": the freeze saved it, and catching up gives the freeze back. */
  kind: "lost" | "frozen";
  /** The streak as it was before the missed day. */
  streak: number;
  /** The streak once you have caught up. */
  after: number;
}

export interface StreakInfo {
  current: number;
  best: number;
  playedToday: boolean;
  /** This week's freeze is still unused. */
  freezeReady: boolean;
  /** Puzzle the freeze was spent on this week, if any. */
  freezeUsedOn: number | null;
  frozen: Set<number>;
  /** Missed days that were caught up the day after. */
  rescued: Set<number>;
  /** This week's catch-up is still unused. */
  rescueReady: boolean;
  /** The catch-up on offer today, if any. */
  rescue: Rescue | null;
  /** Streak is alive but today isn't played yet. */
  atRisk: boolean;
  dayState: (puzzle: number) => DayState;
}

export function playedPuzzles(results: readonly GameResult[]): Set<number> {
  return new Set(results.filter((r) => r.mode === "daily" && r.puzzle !== undefined).map((r) => r.puzzle!));
}

export function streakInfo(results: readonly GameResult[], today: number): StreakInfo {
  const played = playedPuzzles(results);
  const caughtUp = new Set(results.filter((r) => r.rescue && r.puzzle !== undefined).map((r) => r.puzzle!));
  const frozen = new Set<number>();
  const rescued = new Set<number>();
  const usedWeeks = new Set<number>();
  const rescueWeeks = new Set<number>();
  let rescue: Rescue | null = null;
  let streak = 0;
  let best = 0;
  for (let p = 1; p < today; p++) {
    const before = streak;
    if (played.has(p)) {
      streak++;
    } else if (caughtUp.has(p) && !rescueWeeks.has(weekOf(p))) {
      rescueWeeks.add(weekOf(p));
      rescued.add(p);
      streak++;
    } else if (streak > 0 && !usedWeeks.has(weekOf(p))) {
      usedWeeks.add(weekOf(p));
      frozen.add(p);
    } else {
      streak = 0;
    }
    if (p === today - 1 && before > 0 && !played.has(p) && !rescueWeeks.has(weekOf(p))) {
      rescue = { puzzle: p, kind: frozen.has(p) ? "frozen" : "lost", streak: before, after: before + 1 + (played.has(today) ? 1 : 0) };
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
    rescued,
    rescueReady: !rescueWeeks.has(week),
    rescue,
    atRisk: streak > 0 && !playedToday,
    dayState: (p) => (p < 1 ? "before" : p > today ? "future" : played.has(p) || rescued.has(p) ? "played" : p === today ? "today" : frozen.has(p) ? "frozen" : "missed"),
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

/** How strongly the fire burns: small on day one, full size after about ten days, growing until 150 or so. */
export function flameStrength(days: number): number {
  return Math.min(1.35, 0.72 + 0.122 * Math.log(Math.max(1, days)));
}

/** Hours and minutes until local midnight, for the "streak in danger" note. */
export function untilMidnight(now: Date): { h: number; m: number; ms: number } {
  const end = new Date(now);
  end.setHours(24, 0, 0, 0);
  const ms = end.getTime() - now.getTime();
  return { h: Math.floor(ms / 3_600_000), m: Math.floor((ms % 3_600_000) / 60_000), ms };
}
