import { setPicks } from "./daily-picks";
import { cleanPicks } from "./pick-rules";
import { SERVER_SYNC } from "./server-sync";

/**
 * Brings the admin's picked Daily Sets to the browser: from a local cache at once (so a reload
 * doesn't flash the wrong games), then from the server once per page load and every few minutes.
 */
const CACHE_KEY = "ff:v1:daily-picks";
const REFRESH_MS = 5 * 60_000;
let lastFetch = 0;
let fromCache = false;

function readCache() {
  if (fromCache) return;
  fromCache = true;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (raw) setPicks(cleanPicks(JSON.parse(raw)));
  } catch {
    /* ignore */
  }
}

export function syncPicks(): void {
  if (typeof window === "undefined") return;
  readCache();
  if (!SERVER_SYNC || Date.now() - lastFetch < REFRESH_MS) return;
  lastFetch = Date.now();
  fetch("/api/daily-picks", { credentials: "same-origin" })
    .then((r) => (r.ok ? r.json() : null))
    .then((body: { picks?: unknown } | null) => {
      if (!body) return;
      const picks = cleanPicks(body.picks);
      setPicks(picks);
      try {
        window.localStorage.setItem(CACHE_KEY, JSON.stringify(picks));
      } catch {
        /* ignore */
      }
    })
    .catch(() => {
      lastFetch = 0; // try again on the next tick
    });
}
