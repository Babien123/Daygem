"use client";

import { useSyncExternalStore } from "react";

/**
 * While the results screen lights the streak's flame, the top bar keeps yesterday's number until the
 * sparks reach it. Null = nothing held, show the real streak.
 */
let held: number | null = null;
const listeners = new Set<() => void>();

export function holdStreak(shown: number | null) {
  if (held === shown) return;
  held = shown;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** The streak the top bar should show right now. */
export function useShownStreak(streak: number): number {
  return useSyncExternalStore(subscribe, () => held, () => null) ?? streak;
}
