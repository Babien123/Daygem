"use client";

import { useSyncExternalStore } from "react";
import { COVERS_KEY } from "./still-script";

/**
 * "Moving covers" (Settings): whether covers and the light behind them move by themselves.
 *
 * Follow it for decoration that moves without being asked: covers that float, tilt or shine, drifting
 * backdrops, looping glows. Don't use it for a game's own movement or for one-off moments (a streak, a
 * new league): those only follow the device's "reduce motion".
 *
 * - CSS: `:global(html[data-still]) .thing { animation: none; }` beside the prefers-reduced-motion rule.
 * - Code: `coversMove()` when something starts, `useCoversMove()` in a component. Both also say no when
 *   the device asks for less motion.
 */
const REDUCED = "(prefers-reduced-motion: reduce)";

const listeners = new Set<() => void>();

/** The player's own choice, whatever the device asks for. */
export function coversChoice(): boolean {
  return typeof document === "undefined" || document.documentElement.dataset.still === undefined;
}

export function setCoversMove(on: boolean) {
  const root = document.documentElement;
  if (on) delete root.dataset.still;
  else root.dataset.still = "";
  try {
    window.localStorage.setItem(COVERS_KEY, on ? "move" : "still");
  } catch {
    /* private mode: the choice lasts for this visit */
  }
  listeners.forEach((l) => l());
}

export const deviceWantsStill = () => typeof window !== "undefined" && window.matchMedia(REDUCED).matches;

/** May covers move right now? */
export const coversMove = () => coversChoice() && !deviceWantsStill();

function subscribe(l: () => void) {
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener("change", l);
  listeners.add(l);
  return () => {
    mq.removeEventListener("change", l);
    listeners.delete(l);
  };
}

export const useCoversMove = () => useSyncExternalStore(subscribe, coversMove, () => true);
export const useCoversChoice = () => useSyncExternalStore(subscribe, coversChoice, () => true);
export const useDeviceWantsStill = () => useSyncExternalStore(subscribe, deviceWantsStill, () => false);
