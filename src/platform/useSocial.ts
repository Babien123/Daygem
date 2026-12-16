"use client";

import { useMemo } from "react";
import { allAchievements } from "./achievements";
import { useHydrated, usePlayer, useResults, useToday } from "./hooks";
import { leagueState } from "./league";
import { displayName } from "./player";
import { streakInfo } from "./streak";

export function useStreak() {
  const today = useToday();
  const results = useResults();
  return useMemo(() => (today ? streakInfo(results, today.puzzle) : null), [results, today]);
}

/** Your public group this week. Recomputed when results change (cheap: 25 players × 7 days). */
export function useLeague() {
  const today = useToday();
  const results = useResults();
  const player = usePlayer();
  const hydrated = useHydrated();
  const name = displayName(player);
  // Rivals fill in through the day; the 30-second clock tick in useToday is enough to refresh.
  return useMemo(() => (today && hydrated ? leagueState(results, name, today.puzzle) : null), [results, today, name, hydrated]);
}

export function useAchievements() {
  const today = useToday();
  const results = useResults();
  const player = usePlayer();
  const league = useLeague();
  return useMemo(
    () => (today ? allAchievements({ results, today: today.puzzle, todayKey: today.dateKey, player, league }) : null),
    [today, results, player, league],
  );
}
