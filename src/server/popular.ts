import { sql } from "drizzle-orm";
import type { Db } from "./db/client";

/** How far back "most played" and "trending" look. */
export const POPULAR_DAYS = 30;
/** Trending: a play from a week ago weighs half as much as one from today. */
export const TREND_HALF_LIFE_DAYS = 7;

export interface PlayStats {
  /** Player-days per game over the last POPULAR_DAYS: orders games inside a category. */
  counts: Record<string, number>;
  /** The same, with recent days weighing more: what's being played right now (Trending). */
  trend: Record<string, number>;
  /** Players' stars per game (all time): average and how many rated. Feeds the "★ 4.6" on cards and nudges Trending. */
  ratings: Record<string, { avg: number; n: number }>;
}

/**
 * How much each game has been played lately. Counts player-days, not runs: one person replaying a
 * game 40 times in an evening counts once for that day, so a single grinder can't push a game to the
 * top. Finished dailies, practice and ghost runs count; imported (pre-server) and rejected results
 * don't. Trending weighs each player-day by its age, so a game that took off this week (a new one,
 * say) passes one that was big three weeks ago.
 */
export async function playStats(db: Db, now = new Date()): Promise<PlayStats> {
  const since = new Date(now.getTime() - POPULAR_DAYS * 86_400_000);
  const today = now.toISOString().slice(0, 10);
  const r = await db.execute(sql`
    select game_id as "gameId", count(*)::int as n,
           sum(power(0.5, (${today}::date - day) / ${TREND_HALF_LIFE_DAYS}::float))::float as trend
    from (
      select distinct game_id, user_id, (finished_at at time zone 'UTC')::date as day
      from attempt
      where finished_at is not null and finished_at > ${since} and status in ('counted', 'review', 'practice')
    ) d
    group by game_id`);
  const counts: Record<string, number> = {};
  const trend: Record<string, number> = {};
  for (const row of r.rows as unknown as { gameId: string; n: number; trend: number }[]) {
    counts[row.gameId] = row.n;
    trend[row.gameId] = Math.round(row.trend * 100) / 100;
  }
  const rr = await db.execute(sql`select game_id as "gameId", avg(stars)::float as avg, count(*)::int as n from game_rating group by game_id`);
  const ratings: Record<string, { avg: number; n: number }> = {};
  for (const row of rr.rows as unknown as { gameId: string; avg: number; n: number }[]) ratings[row.gameId] = { avg: Math.round(row.avg * 100) / 100, n: row.n };
  return { counts, trend, ratings };
}
