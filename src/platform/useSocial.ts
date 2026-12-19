"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { allAchievements } from "./achievements";
import { useHydrated, usePlayer, useResults, useToday } from "./hooks";
import { leagueState } from "./league";
import { displayName } from "./player";
import { SERVER_SYNC } from "./server-sync";
import { loadServerLeague, serverLeague, toLeagueState } from "./server-league";
import { streakInfo } from "./streak";

export function useStreak() {
  const today = useToday();
  const results = useResults();
  return useMemo(() => (today ? streakInfo(results, today.puzzle) : null), [results, today]);
}

const noServerLeague = () => null;

/**
 * Your public group this week. On the live site it is the real group from the server (real players
 * plus practice rivals in the empty places); offline it is the local practice league.
 */
export function useLeague() {
  const today = useToday();
  const results = useResults();
  const player = usePlayer();
  const hydrated = useHydrated();
  const name = displayName(player);
  const server = useSyncExternalStore(serverLeague.subscribe, SERVER_SYNC ? serverLeague.get : noServerLeague, noServerLeague);
  useEffect(() => {
    if (SERVER_SYNC && today) loadServerLeague(today.puzzle);
  }, [today]);
  // Rivals fill in through the day; the 30-second clock tick in useToday is enough to refresh.
  return useMemo(() => {
    if (!today || !hydrated) return null;
    if (SERVER_SYNC) {
      if (!server) return null;
      if (!server.data) return leagueState(results, name, today.puzzle); // server unreachable: local league
      const now = new Date();
      return toLeagueState(server.data, player.name.trim(), today.puzzle, (now.getHours() * 60 + now.getMinutes()) / 1440);
    }
    return leagueState(results, name, today.puzzle);
  }, [results, today, name, hydrated, server, player.name]);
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
