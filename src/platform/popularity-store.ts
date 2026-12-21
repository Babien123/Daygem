"use client";

import { useEffect, useSyncExternalStore } from "react";
import { NO_STATS, type PlayCounts, type PlayStats } from "./popularity";
import { SERVER_SYNC } from "./server-sync";

/**
 * Play counts from /api/popular, kept in localStorage so a returning visitor gets the right order at
 * once, and refreshed in the background when older than ten minutes. Without a server (local mode,
 * the preview) it stays empty and games keep their catalog order.
 */
const KEY = "daygem:popular";
const MAX_AGE = 10 * 60_000;
const listeners = new Set<() => void>();
let stats: PlayStats | null = null;
let fetchedAt = 0;
let loading = false;

const isMap = (x: unknown): x is PlayCounts => !!x && typeof x === "object" && !Array.isArray(x);

function load(): PlayStats {
  if (stats) return stats;
  if (typeof window === "undefined") return NO_STATS;
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as { at?: number; counts?: unknown; trend?: unknown } | null;
    if (raw && isMap(raw.counts) && isMap(raw.trend)) {
      stats = { counts: raw.counts, trend: raw.trend };
      fetchedAt = typeof raw.at === "number" ? raw.at : 0;
      return stats;
    }
  } catch {
    /* bad JSON or storage off: fetch fresh */
  }
  stats = NO_STATS;
  return stats;
}

function set(next: PlayStats) {
  stats = next;
  fetchedAt = Date.now();
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ at: fetchedAt, ...next }));
  } catch {
    /* fine: keep it for this page view */
  }
  listeners.forEach((l) => l());
}

async function refresh() {
  load();
  if (!SERVER_SYNC || loading || Date.now() - fetchedAt < MAX_AGE) return;
  loading = true;
  try {
    const r = await fetch("/api/popular");
    if (r.ok) {
      const body = (await r.json()) as { counts?: unknown; trend?: unknown };
      if (isMap(body.counts) && isMap(body.trend)) set({ counts: body.counts, trend: body.trend });
    }
  } catch {
    /* offline: keep the cached order */
  } finally {
    loading = false;
  }
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** How much each game was played lately: `counts` (player-days over 30 days) and `trend`. Empty until known. */
export function usePlayStats(): PlayStats {
  const c = useSyncExternalStore(subscribe, load, () => NO_STATS);
  useEffect(() => {
    void refresh();
  }, []);
  return c;
}
