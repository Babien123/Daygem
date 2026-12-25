"use client";

import { useEffect, useSyncExternalStore } from "react";

/**
 * The light behind the whole site: a soft, blurred wash of one game's poster. A page says which game
 * is in focus (the game on the home screen, the game being played); with none, the site's own calm
 * light shows.
 */
let current: string | null = null;
const listeners = new Set<() => void>();

export function setAmbient(gameId: string | null) {
  if (current === gameId) return;
  current = gameId;
  for (const l of listeners) l();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useAmbientGame(): string | null {
  return useSyncExternalStore(subscribe, () => current, () => null);
}

/** Lights the site with this game's poster while the calling view is on screen. */
export function useAmbient(gameId: string | null | undefined) {
  useEffect(() => {
    setAmbient(gameId ?? null);
  }, [gameId]);
  useEffect(() => () => setAmbient(null), []);
}
