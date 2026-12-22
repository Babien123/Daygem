import { and, eq, inArray, sql } from "drizzle-orm";
import { gameById } from "@/games/registry";
import { type BoardRange, isRange, MIN_TODAY, rangeDays } from "@/platform/board-range";
import { isVariant } from "@/platform/variant";
import { dayBests, gameBests } from "./bests";
import { gamesForPuzzle } from "@/platform/schedule";
import { loadPicks } from "./daily-picks";
import { dateKeyForPuzzle, puzzlesOfWeek } from "@/platform/theme";
import { cleanName, isBlockedName } from "@/platform/names";
import type { Db } from "./db/client";
import { attempt, profile } from "./db/schema";
import { dayTotals, histogram, median, neighbours, pageOf, rank, weekTotals, type Histogram } from "./ranking";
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
  /** Game boards: which stretch of time, and which difficulty/theme ("" = standard). */
  range?: BoardRange;
  variant?: string;
  /** Game boards, when asked about a run you just finished: did it count, and where you stood without it. */
  run?: { status: string; score: number; previousBest: number | null; previousRank: number | null } | null;
  /** The games that count on this board (the Daily Set for daily/weekly). */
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

/** What a run just finished did to your place: your best and rank on this board without it. */
async function runEffect(db: Db, userId: string, id: string, q: { gameId: string; variant: string; days: { from: number; to: number } | null }, entries: readonly { userId: string; score: number }[]) {
  const [row] = await db.select().from(attempt).where(and(eq(attempt.id, id), eq(attempt.userId, userId)));
  if (!row || row.score === null || row.gameId !== q.gameId || row.variant !== q.variant) return null;
  const [{ best } = { best: null }] = await db
    .select({ best: sql<number | null>`max(${attempt.score})::int` })
    .from(attempt)
    .where(
      and(
        eq(attempt.userId, userId),
        eq(attempt.gameId, q.gameId),
        eq(attempt.variant, q.variant),
        eq(attempt.status, "counted"),
        sql`${attempt.id} <> ${id}`,
        q.days ? sql`${attempt.puzzle} between ${q.days.from} and ${q.days.to}` : undefined,
      ),
    );
  return {
    status: row.status,
    score: row.score,
    previousBest: best,
    previousRank: best === null ? null : 1 + entries.filter((e) => e.userId !== userId && e.score > best).length,
  };
}

/**
 * One board. Only "counted" runs take part: flagged, held, unfinished, imported and ghost runs never
 * do. Every game has a board per range (and variant); Daily Set boards use that day's games only.
 */
export async function leaderboard(
  db: Db,
  q: { board?: unknown; puzzle?: unknown; gameId?: unknown; range?: unknown; variant?: unknown; run?: unknown },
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

  let range: BoardRange = "day";
  let variant = "";
  let run: BoardResponse["run"] = null;
  if (board === "game") {
    const game = typeof q.gameId === "string" ? gameById(q.gameId) : undefined;
    if (!game) return { error: "bad-game", status: 400 };
    const auto = q.range === "auto";
    if (q.range != null && !auto && !isRange(q.range)) return { error: "bad-range", status: 400 };
    if (q.variant != null && !isVariant(game, q.variant)) return { error: "bad-variant", status: 400 };
    gameId = game.id;
    range = isRange(q.range) ? q.range : "day";
    variant = q.variant ?? "";
    let which = { gameId, variant, days: rangeDays(range, puzzle) };
    entries = await gameBests(db, which);
    if (auto && entries.length < MIN_TODAY) {
      range = "all";
      which = { ...which, days: null };
      entries = await gameBests(db, which);
    }
    if (userId && typeof q.run === "string") run = await runEffect(db, userId, q.run, which, entries);
  } else if (board === "daily") {
    const rows = await dayBests(db, { puzzles: [puzzle] });
    entries = dayTotals(rows.filter((r) => games.includes(r.gameId)));
  } else {
    const week = puzzlesOfWeek(puzzle).filter((p) => p >= 1 && p <= puzzle);
    const rows = await dayBests(db, { puzzles: week });
    const days = week.map((p) => {
      const set = gamesForPuzzle(p);
      return dayTotals(rows.filter((r) => r.puzzle === p && set.includes(r.gameId)));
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
      ? { near: near.map(out), dist: histogram(scores, DIST_BUCKETS), median: median(scores), best: scores.length ? Math.max(...scores) : null, runs: range === "day" ? await runsPlayed(db, puzzle, gameId, now) : null, range, variant, run }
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
