import { and, eq, inArray, sql } from "drizzle-orm";
import { gameById } from "@/games/registry";
import { gamesForPuzzle } from "@/platform/schedule";
import { loadPicks } from "./daily-picks";
import { dateKeyForPuzzle, puzzlesOfWeek } from "@/platform/theme";
import { cleanName, isBlockedName } from "@/platform/names";
import type { Db } from "./db/client";
import { attempt, profile } from "./db/schema";
import { dayTotals, histogram, median, neighbours, pageOf, rank, weekTotals, type GameRow, type Histogram } from "./ranking";
import { livePuzzles } from "./rules";

export type Board = "daily" | "game" | "weekly";

export interface BoardRow {
  rank: number;
  name: string;
  score: number;
  /** Daily: set games played. Weekly: days played. */
  games?: number;
  you?: true;
}

export interface BoardResponse {
  board: Board;
  puzzle: number;
  gameId: string | null;
  /** The games that count on this board (the Daily Set for daily/game). */
  games: string[];
  players: number;
  average: number | null;
  top: BoardRow[];
  around: BoardRow[];
  me: BoardRow | null;
  /**
   * One game's board only, for the results screen: the rows right around you (names and scores, as
   * on the public board), a coarse histogram of every player's score, the median and best score, and
   * how many runs of the game were played that day in any mode.
   */
  near?: BoardRow[];
  dist?: Histogram | null;
  median?: number | null;
  best?: number | null;
  runs?: number | null;
}

/** Buckets in the score histogram. Coarse on purpose: a shape, not anyone's score. */
export const DIST_BUCKETS = 30;

/**
 * Every finished run of a game on a puzzle's day: counted or flagged dailies, plus practice and ghost
 * runs that finished on that calendar day (UTC). Cached for a few seconds, since every finisher asks.
 */
const runsCache = new Map<string, { at: number; n: number }>();
const RUNS_TTL_MS = 15_000;
export async function runsPlayed(db: Db, puzzle: number, gameId: string, now = new Date()): Promise<number | null> {
  const key = `${puzzle}:${gameId}`;
  const hit = runsCache.get(key);
  if (hit && now.getTime() - hit.at < RUNS_TTL_MS && now.getTime() >= hit.at) return hit.n;
  try {
    const dayStart = new Date(`${dateKeyForPuzzle(puzzle)}T00:00:00Z`);
    const dayEnd = new Date(dayStart.getTime() + 86_400_000);
    const [{ n } = { n: 0 }] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(attempt)
      .where(
        and(
          eq(attempt.gameId, gameId),
          sql`${attempt.score} is not null`,
          sql`${attempt.finishedAt} is not null`,
          sql`((${attempt.mode} = 'daily' and ${attempt.puzzle} = ${puzzle} and ${attempt.status} <> 'imported') or (${attempt.mode} <> 'daily' and ${attempt.finishedAt} >= ${dayStart} and ${attempt.finishedAt} < ${dayEnd}))`,
        ),
      );
    if (runsCache.size > 500) runsCache.clear();
    runsCache.set(key, { at: now.getTime(), n });
    return n;
  } catch {
    return null;
  }
}

type Failure = { error: string; status: number };

/** A stable stand-in name until the player picks one: "Player 4F2A". */
export function guestName(userId: string): string {
  let h = 2166136261;
  for (let i = 0; i < userId.length; i++) h = Math.imul(h ^ userId.charCodeAt(i), 16777619);
  return `Player ${((h >>> 0) % 0xffff).toString(16).toUpperCase().padStart(4, "0")}`;
}

/** Counted daily attempts for these puzzles (and optionally one game), earliest finish first. */
async function countedRows(db: Db, puzzles: number[], gameId?: string) {
  return db
    .select({ userId: attempt.userId, gameId: attempt.gameId, puzzle: attempt.puzzle, score: attempt.score })
    .from(attempt)
    .where(
      and(
        eq(attempt.mode, "daily"),
        eq(attempt.status, "counted"),
        inArray(attempt.puzzle, puzzles),
        gameId ? eq(attempt.gameId, gameId) : undefined,
      ),
    )
    .orderBy(sql`${attempt.finishedAt} asc`);
}

/**
 * One board. Only "counted" attempts take part: flagged, unfinished, imported and practice runs
 * never do. Daily-set games only, so a game that slipped into the table outside its day can't count.
 */
export async function leaderboard(
  db: Db,
  q: { board?: unknown; puzzle?: unknown; gameId?: unknown },
  userId: string | null,
  now = new Date(),
): Promise<BoardResponse | Failure> {
  const board = q.board;
  if (board !== "daily" && board !== "game" && board !== "weekly") return { error: "bad-board", status: 400 };
  const puzzle = Number(q.puzzle);
  if (!Number.isInteger(puzzle) || puzzle < 1 || puzzle > Math.max(...livePuzzles(now))) return { error: "bad-puzzle", status: 400 };

  let gameId: string | null = null;
  let entries: { userId: string; score: number; games?: number }[];
  await loadPicks(db, { now });
  let games = gamesForPuzzle(puzzle);

  if (board === "game") {
    if (typeof q.gameId !== "string" || !gameById(q.gameId) || !games.includes(q.gameId)) return { error: "bad-game", status: 400 };
    gameId = q.gameId;
    entries = (await countedRows(db, [puzzle], gameId)).map((r) => ({ userId: r.userId, score: r.score ?? 0 }));
  } else if (board === "daily") {
    const rows = await countedRows(db, [puzzle]);
    entries = dayTotals(rows.filter((r) => games.includes(r.gameId)).map((r) => ({ ...r, score: r.score ?? 0 }) as GameRow));
  } else {
    const week = puzzlesOfWeek(puzzle).filter((p) => p >= 1 && p <= puzzle);
    const rows = await countedRows(db, week);
    const days = week.map((p) => {
      const set = gamesForPuzzle(p);
      return dayTotals(rows.filter((r) => r.puzzle === p && set.includes(r.gameId)).map((r) => ({ ...r, score: r.score ?? 0 }) as GameRow));
    });
    entries = weekTotals(days);
    games = [];
  }

  const ranked = rank(entries);
  const view = pageOf(ranked, userId);
  const near = board === "game" ? neighbours(ranked, userId) : [];
  const shown = [...view.top, ...view.around, ...(view.me ? [view.me] : []), ...near];
  const ids = [...new Set(shown.map((r) => r.userId))];
  const names = new Map<string, string>();
  if (ids.length) {
    for (const p of await db.select({ userId: profile.userId, name: profile.name }).from(profile).where(inArray(profile.userId, ids))) {
      if (p.name) names.set(p.userId, p.name);
    }
  }
  const out = (r: (typeof ranked)[number]): BoardRow => ({
    rank: r.rank,
    name: names.get(r.userId) ?? guestName(r.userId),
    score: r.score,
    ...(r.games !== undefined ? { games: r.games } : {}),
    ...(r.userId === userId ? { you: true as const } : {}),
  });

  const scores = ranked.map((r) => r.score);
  const crowd =
    board === "game" && gameId
      ? { near: near.map(out), dist: histogram(scores, DIST_BUCKETS), median: median(scores), best: scores.length ? Math.max(...scores) : null, runs: await runsPlayed(db, puzzle, gameId, now) }
      : null;

  return {
    board,
    puzzle,
    gameId,
    games,
    players: ranked.length,
    average: ranked.length ? Math.round(ranked.reduce((a, r) => a + r.score, 0) / ranked.length) : null,
    top: view.top.map(out),
    around: view.around.map(out),
    me: view.me ? out(view.me) : null,
    ...(crowd ?? {}),
  };
}

/** Sets the public name shown on boards. Empty = back to "Player XXXX". */
export async function setProfileName(db: Db, userId: string, raw: unknown): Promise<{ name: string } | Failure> {
  if (typeof raw !== "string" || raw.length > 64) return { error: "bad-name", status: 400 };
  const name = cleanName(raw);
  if (name && isBlockedName(name)) return { error: "name-not-allowed", status: 422 };
  await db.insert(profile).values({ userId, name }).onConflictDoUpdate({ target: profile.userId, set: { name } });
  return { name };
}
