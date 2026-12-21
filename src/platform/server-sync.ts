import { playerStore } from "./player";
import { refreshServerLeague } from "./server-league";
import { resultsStore } from "./results-store";
import type { Distribution, Placement } from "./rank";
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
      void syncName(playerStore.get().name);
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
  const k = key(result.gameId, result.puzzle);
  const pending = started.get(k);
  if (!pending) return;
  finished.set(
    k,
    pending
      .then((id) =>
        id ? post(`/api/attempts/${id}/finish`, { score: result.score, durationMs: result.durationMs, rounds: result.rounds, timeline: result.timeline }) : null,
      )
      .then((r) => {
        if (r?.ok) refreshServerLeague();
        return Boolean(r?.ok);
      })
      .catch(() => false),
  );
}

const finished = new Map<string, Promise<boolean>>();

/**
 * "You're #3 of 12 today" for a daily just played: waits for the finish to reach the server, then
 * reads that game's board. Null when it wasn't recorded (offline, or already played on another day).
 */
export async function rankAfterFinish(gameId: string, puzzle: number): Promise<{ rank: number; players: number } | null> {
  const done = finished.get(key(gameId, puzzle));
  if (!done || !(await done)) return null;
  const b = await fetchBoard("game", puzzle, gameId);
  return b?.me ? { rank: b.me.rank, players: b.players } : null;
}

/** A game's board as a placement for the results screen. Null when you aren't on it. */
export function placementFromBoard(b: BoardData | null): (Placement & { kind: "today" }) | null {
  if (!b?.me || b.players <= 0) return null;
  return {
    kind: "today",
    rank: b.me.rank,
    players: b.players,
    runs: typeof b.runs === "number" ? b.runs : null,
    dist: b.dist ?? null,
    median: b.median ?? null,
    best: b.best ?? null,
    near: (b.near ?? []).map((r) => ({ rank: r.rank, name: r.name, score: r.score, ...(r.you ? { you: true as const } : {}) })),
  };
}

/**
 * Where a daily you just finished puts you among today's players, with the crowd around it. Waits for
 * the finish to reach the server first. Null when it wasn't recorded (offline, server off).
 */
export async function placementAfterFinish(gameId: string, puzzle: number): Promise<(Placement & { kind: "today" }) | null> {
  const done = finished.get(key(gameId, puzzle));
  if (!done || !(await done)) return null;
  return placementFromBoard(await fetchBoard("game", puzzle, gameId));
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

/** The same, for callers that need to wait for it. */
export function warmUp(): Promise<boolean> {
  return SERVER_SYNC ? ensureReady() : Promise.resolve(false);
}

// ---------- leaderboards (stage 2) ----------

export type BoardKind = "daily" | "game" | "weekly";
export interface BoardRow {
  rank: number;
  name: string;
  score: number;
  games?: number;
  you?: true;
}
export interface BoardData {
  board: BoardKind;
  puzzle: number;
  gameId: string | null;
  games: string[];
  players: number;
  average: number | null;
  top: BoardRow[];
  around: BoardRow[];
  me: BoardRow | null;
  /** One game's board only (see the server's BoardResponse). */
  near?: BoardRow[];
  dist?: Distribution | null;
  median?: number | null;
  best?: number | null;
  runs?: number | null;
}

const NAME_KEY = "daygem:syncedName";

/** Sends the local display name to the server when it changed since the last send. */
export async function syncName(name: string): Promise<void> {
  if (!SERVER_SYNC) return;
  try {
    if (window.localStorage.getItem(NAME_KEY) === name) return;
  } catch {
    return;
  }
  if (!(await ensureReady())) return;
  const r = await post("/api/profile", { name }).catch(() => null);
  if (r?.ok) {
    try {
      window.localStorage.setItem(NAME_KEY, name);
    } catch {
      /* ignore */
    }
  }
}

/** One leaderboard. Null when the server can't be reached. */
export async function fetchBoard(board: BoardKind, puzzle: number, gameId?: string): Promise<BoardData | null> {
  if (!SERVER_SYNC) return null;
  try {
    await ensureReady();
    const q = new URLSearchParams({ board, puzzle: String(puzzle), ...(gameId ? { game: gameId } : {}) });
    const r = await fetch(`/api/leaderboard?${q}`, { credentials: "same-origin" });
    return r.ok ? ((await r.json()) as BoardData) : null;
  } catch {
    return null;
  }
}

/** A star rating from the results screen (the latest one per game wins on the server too). */
export function syncRating(gameId: string, stars: number, plays: number, reasons: readonly string[] = []): void {
  if (!SERVER_SYNC) return;
  void ensureReady()
    .then((ok) => (ok ? post("/api/ratings", { gameId, stars, plays, reasons }) : null))
    .catch(() => null);
}
