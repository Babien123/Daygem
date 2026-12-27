"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

/**
 * The light behind the whole site: a soft, blurred wash of one game's poster. A page says which game
 * is in focus (the game on the home screen, the game being played); with none, the site's own calm
 * light shows.
 */
let current: string | null = null;
/**
 * Every view on screen that has a say, latest last; the latest decides. During a page swipe two pages
 * are up at once, and one leaving must not put out the other's light.
 */
let owners: { game: string | null }[] = [];
const listeners = new Set<() => void>();

function light() {
  const gameId = owners.at(-1)?.game ?? null;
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
  const me = useRef<{ game: string | null }>(null);
  useEffect(() => {
    const mine = { game: null };
    me.current = mine;
    owners.push(mine);
    return () => {
      owners = owners.filter((o) => o !== mine);
      light();
    };
  }, []);
  useEffect(() => {
    if (me.current) me.current.game = gameId ?? null;
    light();
  }, [gameId]);
}
