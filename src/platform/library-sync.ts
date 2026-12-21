"use client";

import { useEffect, useSyncExternalStore } from "react";
import { favoritesStore } from "./favorites";
import { SERVER_SYNC, warmUp } from "./server-sync";

/**
 * Keeps Favorites and Continue playing on the player's account (/api/me/library), so they follow
 * them between devices once they sign in with email or Google. Guests have an account too (made on
 * first use), so nothing is lost when they save later. Off without a server: then both lists are
 * this device's only.
 *
 * Favourites: whole-list, newest wins. Every heart tap sends the list with the time it changed; on
 * page load the account's list replaces this device's when it is newer.
 * Continue playing: the account's latest games (from every device's plays), merged with this
 * device's results by the caller.
 */
export interface RecentGame {
  gameId: string;
  at: string;
}

const RECENT_KEY = "daygem:recent-remote";
const EMPTY: readonly RecentGame[] = Object.freeze([]);
const listeners = new Set<() => void>();
let recent: readonly RecentGame[] | null = null;
let started = false;
let pushTimer: ReturnType<typeof setTimeout> | null = null;

function readRecent(): readonly RecentGame[] {
  if (recent) return recent;
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(RECENT_KEY) ?? "[]");
    recent = Array.isArray(raw) ? raw.filter((x): x is RecentGame => !!x && typeof x.gameId === "string" && typeof x.at === "string") : EMPTY;
  } catch {
    recent = EMPTY;
  }
  return recent;
}

function setRecent(next: RecentGame[]) {
  recent = next;
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

type Library = { favorites: string[]; favoritesAt: string | null; recent: RecentGame[] };

async function pull() {
  if (!(await warmUp())) return;
  const r = await fetch("/api/me/library", { credentials: "same-origin" }).catch(() => null);
  if (!r?.ok) return;
  const lib = (await r.json()) as Library;
  if (Array.isArray(lib.recent)) setRecent(lib.recent);
  const mine = favoritesStore.changedAt();
  if (lib.favoritesAt && (!mine || lib.favoritesAt > mine)) favoritesStore.replace(lib.favorites, lib.favoritesAt);
  else if (mine && (!lib.favoritesAt || mine > lib.favoritesAt)) await push();
}

async function push() {
  const at = favoritesStore.changedAt() ?? new Date().toISOString();
  if (!(await warmUp())) return;
  const r = await fetch("/api/me/library", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ favorites: favoritesStore.get(), at }),
  }).catch(() => null);
  if (!r?.ok) return;
  // The server keeps a newer list from another device: take that one.
  const saved = (await r.json()) as { favorites: string[]; favoritesAt: string };
  if (saved.favoritesAt > at) favoritesStore.replace(saved.favorites, saved.favoritesAt);
}

/** Starts the sync once per page load (only on the live site). */
export function startLibrarySync() {
  if (!SERVER_SYNC || started || typeof window === "undefined") return;
  started = true;
  void pull();
  favoritesStore.onChange(() => {
    // Quick taps on several hearts go as one request.
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(() => void push(), 600);
  });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Games played lately on any of the player's devices (from the account), latest first. */
export function useRemoteRecent(): readonly RecentGame[] {
  const r = useSyncExternalStore(subscribe, readRecent, () => EMPTY);
  useEffect(startLibrarySync, []);
  return r;
}
