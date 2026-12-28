"use client";

import { useSyncExternalStore } from "react";

/**
 * While the results screen lights the streak's flame, the top bar keeps the number from before the run.
 * When the sparks reach it, it counts up and its flame burns for as long as the results are open (also
 * after a rescue, when today's own game is still to be played).
 */
let held: number | null = null;
let burning = false;
const listeners = new Set<() => void>();

function set(nextHeld: number | null, nextBurning: boolean) {
  if (held === nextHeld && burning === nextBurning) return;
  held = nextHeld;
  burning = nextBurning;
  listeners.forEach((l) => l());
}

export const streakMoment = {
  hold: (shown: number) => set(shown, false),
  land: () => set(null, true),
  end: () => set(null, false),
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** The streak the top bar should show right now. */
export function useShownStreak(streak: number): number {
  return useSyncExternalStore(subscribe, () => held, () => null) ?? streak;
}

/** True once the sparks have lit the top bar's flame. */
export function useStreakBurning(): boolean {
  return useSyncExternalStore(subscribe, () => burning, () => false);
}
