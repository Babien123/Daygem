import { resultsStore } from "./results-store";
import type { GameResult } from "./types";

/**
 * Sends daily attempts to the server (stage 1). The site still runs on the local results store; the
 * server keeps its own copy so real leaderboards can be built on it. Everything here is
 * fire-and-forget: if the server is off or unreachable, play carries on exactly as before.
 *
 * On only when the site was built with a database (NEXT_PUBLIC_SERVER_SYNC, set in next.config).
 */
export const SERVER_SYNC = process.env.NEXT_PUBLIC_SERVER_SYNC === "1";

const IMPORTED_KEY = "daygem:imported";
const post = (url: string, body: unknown) =>
  fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), credentials: "same-origin" });

let ready: Promise<boolean> | null = null;

/** A guest session (made on first use), plus the one-time upload of local history. */
function ensureReady(): Promise<boolean> {
  ready ??= (async () => {
    try {
      const s = await fetch("/api/auth/get-session", { credentials: "same-origin" });
      const session = s.ok ? await s.json() : null;
      if (!session?.user) {
        const r = await post("/api/auth/sign-in/anonymous", {});
        if (!r.ok) return false;
      }
      await importOnce();
      return true;
    } catch {
      return false;
    }
  })().then((ok) => {
    if (!ok) ready = null; // try again next time
    return ok;
  });
  return ready;
}

async function importOnce() {
  try {
    if (window.localStorage.getItem(IMPORTED_KEY)) return;
  } catch {
    return;
  }
  const results = resultsStore
    .getSnapshot()
    .filter((r): r is GameResult & { puzzle: number } => r.mode === "daily" && typeof r.puzzle === "number")
    .map((r) => ({ gameId: r.gameId, puzzle: r.puzzle, score: r.score, durationMs: r.durationMs, finishedAt: r.finishedAt }));
  const res = await post("/api/import", { results });
  if (res.ok) {
    try {
      window.localStorage.setItem(IMPORTED_KEY, new Date().toISOString());
    } catch {
      /* ignore */
    }
  }
}

const started = new Map<string, Promise<string | null>>();
const key = (gameId: string, puzzle: number) => `${gameId}:${puzzle}`;

/** Called when the player presses Play on a daily game. */
export function syncStart(gameId: string, puzzle: number): void {
  if (!SERVER_SYNC) return;
  const k = key(gameId, puzzle);
  if (started.has(k)) return;
  started.set(
    k,
    (async () => {
      if (!(await ensureReady())) return null;
      const r = await post("/api/attempts", { gameId, puzzle, tzOffset: -new Date().getTimezoneOffset() });
      if (!r.ok) return null;
      const a = (await r.json()) as { id: string; status: string };
      return a.status === "started" ? a.id : null;
    })().catch(() => null),
  );
}

/** Called once the daily game is over. */
export function syncFinish(result: GameResult): void {
  if (!SERVER_SYNC || result.mode !== "daily" || typeof result.puzzle !== "number") return;
  const pending = started.get(key(result.gameId, result.puzzle));
  if (!pending) return;
  void pending
    .then((id) =>
      id ? post(`/api/attempts/${id}/finish`, { score: result.score, durationMs: result.durationMs, rounds: result.rounds, timeline: result.timeline }) : null,
    )
    .catch(() => null);
}

/** Practice and ghost runs, so the admin page can see which games people choose. */
export function syncPlay(result: GameResult): void {
  if (!SERVER_SYNC || result.mode === "daily") return;
  void ensureReady()
    .then((ok) =>
      ok
        ? post("/api/plays", { gameId: result.gameId, mode: result.mode, score: result.score, durationMs: result.durationMs, difficulty: result.difficulty, puzzle: result.ghost?.puzzle })
        : null,
    )
    .catch(() => null);
}

/** Starts the guest session early (e.g. on the daily page) so Play doesn't wait on it. */
export function syncWarmUp(): void {
  if (SERVER_SYNC) void ensureReady();
}
