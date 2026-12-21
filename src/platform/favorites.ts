"use client";

import { useSyncExternalStore } from "react";

/**
 * Games the player marked with the heart, newest first. Kept on this device (localStorage), like
 * best scores; moves to the account when results do.
 */
const KEY = "daygem:favorites";
const listeners = new Set<() => void>();
const EMPTY: readonly string[] = Object.freeze([]);
let cache: readonly string[] | null = null;

function read(): readonly string[] {
  if (cache) return cache;
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    cache = Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : EMPTY;
  } catch {
    cache = EMPTY;
  }
  return cache;
}

function write(next: readonly string[]) {
  cache = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage off: keep it for this page view */
  }
  listeners.forEach((l) => l());
}

export const favoritesStore = {
  get: read,
  has: (id: string) => read().includes(id),
  /** Adds (to the front) or removes a game. Returns whether it is a favourite now. */
  toggle(id: string): boolean {
    const list = read();
    const on = !list.includes(id);
    write(on ? [id, ...list] : list.filter((x) => x !== id));
    return on;
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) {
        cache = null;
        listener();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  },
};

/** Favourite game ids, newest first. Empty on the server and before hydration. */
export function useFavorites(): readonly string[] {
  return useSyncExternalStore(favoritesStore.subscribe, read, () => EMPTY);
}
