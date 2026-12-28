import { playerStore } from "./player";
import { refreshServerLeague } from "./server-league";
import { resultsStore } from "./results-store";
import type { AskRange, BoardRange } from "./board-range";
import type { BoardPlacement, Distribution, RunEffect } from "./rank";
import type { DifficultyId, GameResult } from "./types";
import { trackGame } from "./visits";

/**
 * Sends runs to the server. The site still runs on the local results store; the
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

/** Runs of this visit by their seed (every run has its own): the server's id for each, or null when it has none. */
const started = new Map<string, Promise<string | null>>();
const finished = new Map<string, Promise<string | null>>();

const startRun = async (body: Record<string, unknown>): Promise<{ id: string; status: string } | null> => {
  const r = await post("/api/attempts", { ...body, tzOffset: -new Date().getTimezoneOffset() });
  return r.ok ? ((await r.json()) as { id: string; status: string }) : null;
};

/**
 * Called when the player presses Play. `daily` is the puzzle number for a first go at today's shared
 * puzzle; every other run (free play, another go at a daily) counts for today's boards as it is.
 */
export function syncStart(seed: string, run: { gameId: string; daily?: number; difficulty?: DifficultyId; theme?: string }): void {
  if (!SERVER_SYNC || started.has(seed)) return;
  trackGame("start", run.gameId);
  started.set(
    seed,
    (async () => {
      if (!(await ensureReady())) return null;
      void syncName(playerStore.get().name);
      const a = run.daily === undefined ? null : await startRun({ gameId: run.gameId, puzzle: run.daily });
      if (a?.status === "started") return a.id;
      // Not a daily, or this daily is already finished (on another device): an ordinary run.
      const p = await startRun({ mode: "practice", gameId: run.gameId, difficulty: run.difficulty, theme: run.theme });
      return p?.id ?? null;
    })().catch(() => null),
  );
}

/** Called once a run is over (not for ghost duels). */
export function syncFinish(result: GameResult): void {
  if (!SERVER_SYNC || result.mode === "ghost" || finished.has(result.seed)) return;
  trackGame("finish", result.gameId);
  const run = (async () => {
    const id = await started.get(result.seed);
    if (!id) {
      if (result.mode === "practice") recordPlay(result);
      return null;
    }
    const r = await post(`/api/attempts/${id}/finish`, { score: result.score, durationMs: result.durationMs, rounds: result.rounds, timeline: result.timeline });
    if (!r.ok) return null;
    refreshServerLeague();
    return id;
  })().catch(() => null);
  finished.set(result.seed, run);
}

/** A game's board as a placement for the results screen. Null when you aren't on it. */
export function placementFromBoard(b: BoardData | null): BoardPlacement | null {
  if (!b?.me || b.players <= 0) return null;
  const row = (r: BoardRow) => ({ rank: r.rank, name: r.name, score: r.score, ...(r.you ? { you: true as const } : {}) });
  return {
    kind: "today",
    range: b.range ?? "day",
    rank: b.me.rank,
    score: b.me.score,
    players: b.players,
    runs: typeof b.runs === "number" ? b.runs : null,
    dist: b.dist ?? null,
    median: b.median ?? null,
    best: b.best ?? null,
    near: (b.near ?? []).map(row),
    leader: b.top[0] ? row(b.top[0]) : null,
    run: b.run ?? null,
  };
}

/**
 * The board after a run you just finished. Waits for the finish to reach the server first. Null when
 * the run wasn't recorded (offline, server off).
 */
export async function boardAfterFinish(seed: string, q: { gameId: string; puzzle: number; variant: string; range: AskRange }): Promise<BoardData | null> {
  const id = await finished.get(seed);
  return id ? fetchGameBoard({ ...q, run: id }) : null;
}

/** The board a new run plays for, as it stands when the run starts: your last run has been counted first. */
export async function boardForRun(q: { gameId: string; puzzle: number; variant: string }): Promise<BoardData | null> {
  await [...finished.values()].at(-1);
  return fetchGameBoard({ ...q, range: "auto" });
}

/** Ghost duels, and free play the server didn't see start, so the admin page can see what people choose. */
export function recordPlay(result: GameResult): void {
  if (!SERVER_SYNC || result.mode === "daily") return;
  if (result.mode === "ghost") trackGame("finish", result.gameId); // others are counted in syncFinish
  void ensureReady()
    .then((ok) =>
      ok
        ? post("/api/plays", { gameId: result.gameId, mode: result.mode, score: result.score, durationMs: result.durationMs, difficulty: result.difficulty, puzzle: result.mode === "ghost" ? result.puzzle : undefined })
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
  range?: BoardRange;
  variant?: string;
  run?: RunEffect | null;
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

async function getBoard(q: Record<string, string>): Promise<BoardData | null> {
  if (!SERVER_SYNC) return null;
  try {
    await ensureReady();
    const r = await fetch(`/api/leaderboard?${new URLSearchParams(q)}`, { credentials: "same-origin" });
    return r.ok ? ((await r.json()) as BoardData) : null;
  } catch {
    return null;
  }
}

/** The Daily Set or weekly board, or today's board for one game. Null when the server can't be reached. */
export const fetchBoard = (board: BoardKind, puzzle: number, gameId?: string) => getBoard({ board, puzzle: String(puzzle), ...(gameId ? { game: gameId } : {}) });

/** One game's board for a day, week, month or all time, standard or for one difficulty/theme. */
export const fetchGameBoard = (q: { gameId: string; puzzle: number; range: AskRange; variant?: string; run?: string }) =>
  getBoard({ board: "game", puzzle: String(q.puzzle), game: q.gameId, range: q.range, ...(q.variant ? { variant: q.variant } : {}), ...(q.run ? { run: q.run } : {}) });

/** A star rating from the results screen (the latest one per game wins on the server too). */
export function syncRating(gameId: string, stars: number, plays: number, reasons: readonly string[] = []): void {
  if (!SERVER_SYNC) return;
  void ensureReady()
    .then((ok) => (ok ? post("/api/ratings", { gameId, stars, plays, reasons }) : null))
    .catch(() => null);
}
