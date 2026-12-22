"use client";

import { useEffect, useSyncExternalStore } from "react";
import { resultsStore } from "./results-store";
import { SERVER_SYNC, warmUp } from "./server-sync";

/**
 * Your all-time place in each game you have played, from /api/me/places, for the badge on a poster.
 * Kept for the page view and asked again when older than half a minute (a finished game moves it).
 * Empty without a server or before the first answer.
 */
export type Places = Readonly<Record<string, { rank: number; players: number }>>;
const NONE: Places = Object.freeze({});
const MAX_AGE = 30_000;
const listeners = new Set<() => void>();
let places: Places = NONE;
let fetchedAt = 0;
let loading = false;

async function refresh() {
  if (!SERVER_SYNC || loading || Date.now() - fetchedAt < MAX_AGE) return;
  // Someone who hasn't played here has no places: no session is started just to ask.
  if (resultsStore.getSnapshot().length === 0) return;
  loading = true;
  try {
    if (!(await warmUp())) return;
    const r = await fetch("/api/me/places", { credentials: "same-origin" });
    if (r.ok) {
      const body = (await r.json()) as { places?: Places };
      if (body.places && typeof body.places === "object") {
        places = body.places;
        listeners.forEach((l) => l());
      }
    }
    fetchedAt = Date.now();
  } catch {
    /* offline: the badges stay as they were */
  } finally {
    loading = false;
  }
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function usePlaces(): Places {
  const p = useSyncExternalStore(subscribe, () => places, () => NONE);
  useEffect(() => {
    void refresh();
  }, []);
  return p;
}
