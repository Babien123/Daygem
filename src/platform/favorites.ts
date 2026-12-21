"use client";

import { useEffect, useSyncExternalStore } from "react";
import { startLibrarySync } from "./library-sync";

/**
 * Games the player marked with the heart, newest first. Kept on this device (localStorage) and, on
 * the live site, on the player's account too (library-sync.ts), so they follow them to every
 * device they sign in on. `daygem:favorites-at` is when the list last changed here: between
 * devices the newest list wins.
 */
const KEY = "daygem:favorites";
const AT_KEY = "daygem:favorites-at";
const listeners = new Set<() => void>();
const changed = new Set<() => void>();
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

function write(next: readonly string[], at: string) {
  cache = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
    window.localStorage.setItem(AT_KEY, at);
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
    write(on ? [id, ...list] : list.filter((x) => x !== id), new Date().toISOString());
    changed.forEach((l) => l());
    return on;
  },
  /** When the list last changed on this device (ISO), or null if never. */
  changedAt(): string | null {
    try {
      return window.localStorage.getItem(AT_KEY);
    } catch {
      return null;
    }
  },
  /** Takes the account's list (it is newer than this device's). Doesn't count as a change here. */
  replace(list: readonly string[], at: string) {
    const same = list.length === read().length && list.every((x, i) => x === read()[i]);
    if (same) {
      try {
        window.localStorage.setItem(AT_KEY, at);
      } catch {
        /* ignore */
      }
      return;
    }
    write(list, at);
  },
  /** Called after every heart tap (the account sync listens). */
  onChange(listener: () => void) {
    changed.add(listener);
    return () => changed.delete(listener);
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
  useEffect(startLibrarySync, []);
  return useSyncExternalStore(favoritesStore.subscribe, read, () => EMPTY);
}
