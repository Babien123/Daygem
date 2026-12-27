"use client";

import type { CategoryId } from "@/platform/types";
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

/**
 * The backdrop can also be a category's own light (Games, when a category is chosen): two colours, "r, g, b".
 * It travels through the same store as a game id, as "light:<category>", so changes cross-fade the same way.
 */
const CATEGORY_LIGHT: Record<CategoryId | "recent" | "favorites", readonly [string, string]> = {
  geography: ["40, 120, 255", "30, 190, 215"],
  memory: ["176, 70, 240", "240, 80, 190"],
  reaction: ["240, 62, 62", "255, 130, 50"],
  logic: ["20, 175, 120", "30, 160, 200"],
  spatial: ["14, 170, 195", "60, 100, 245"],
  observation: ["112, 78, 255", "190, 80, 250"],
  estimation: ["235, 125, 30", "225, 70, 80"],
  knowledge: ["200, 158, 30", "215, 100, 40"],
  words: ["96, 185, 40", "15, 165, 130"],
  numbers: ["240, 165, 20", "240, 95, 50"],
  sound: ["236, 50, 200", "130, 70, 255"],
  arcade: ["242, 70, 135", "255, 120, 80"],
  strategy: ["88, 116, 205", "120, 90, 225"],
  recent: ["30, 150, 245", "110, 90, 250"],
  favorites: ["245, 62, 110", "190, 70, 240"],
};

/** The two colours of a "light:<category>" backdrop, or null when `focus` is a game. */
export function lightOf(focus: string): readonly [string, string] | null {
  return focus.startsWith("light:") ? (CATEGORY_LIGHT[focus.slice(6) as keyof typeof CATEGORY_LIGHT] ?? null) : null;
}

/** Light the backdrop in a category's colours while the caller is on screen. */
export function useAmbientLight(category: keyof typeof CATEGORY_LIGHT | null) {
  useAmbient(category && `light:${category}`);
}
