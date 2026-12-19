"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { dateKeyOf, puzzleNumberFor } from "./daily";
import { picksStore } from "./daily-picks";
import { syncPicks } from "./picks-sync";
import { playerStore } from "./player";
import { resultsStore } from "./results-store";

export function useResults() {
  return useSyncExternalStore(resultsStore.subscribe, resultsStore.getSnapshot, resultsStore.getServerSnapshot);
}

const noopSubscribe = () => () => {};

/** True after hydration. Use to avoid rendering local-only data on the server. */
export function useHydrated() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

/**
 * Today's local date key and puzzle number; re-evaluates at midnight, and when the admin's picked
 * Daily Sets arrive (so every view that asks "which games today?" renders again).
 */
export function useToday() {
  const [dateKey, setDateKey] = useState<string | null>(null);
  const picks = useSyncExternalStore(picksStore.subscribe, picksStore.version, () => 0);
  useEffect(() => {
    const tick = () => {
      syncPicks();
      setDateKey(dateKeyOf(new Date()));
    };
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);
  // Same object for the same day, so consumers that depend on it (like game seeds) stay stable
  // when the 30-second tick re-renders with an unchanged date.
  // `picks` is a version number: when the picked sets change, consumers recompute which games are today.
  return useMemo(() => (dateKey ? { dateKey, puzzle: puzzleNumberFor(dateKey) } : null), [dateKey, picks]);
}

/** The local player (name, friends, private leagues). */
export function usePlayer() {
  return useSyncExternalStore(playerStore.subscribe, playerStore.get, playerStore.getServerSnapshot);
}
