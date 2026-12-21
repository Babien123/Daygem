import { sql } from "drizzle-orm";
import type { Db } from "./db/client";

/**
 * Everyone may play as often as they like; the best counted run is what goes on a board. All boards,
 * the Daily Set and the leagues read their scores from here, so they can't disagree.
 */

const list = (xs: readonly (string | number)[]) => sql.join(xs.map((x) => sql`${x}`), sql`, `);

/** Each player's best run of one game, between two days (or ever). Ties: whoever got there first comes first. */
export async function gameBests(db: Db, q: { gameId: string; variant: string; days: { from: number; to: number } | null }): Promise<{ userId: string; score: number }[]> {
  const r = await db.execute(sql`
    select user_id as "userId", score from (
      select distinct on (user_id) user_id, score, finished_at
      from attempt
      where game_id = ${q.gameId} and variant = ${q.variant} and status = 'counted' and score is not null
        ${q.days ? sql`and puzzle between ${q.days.from} and ${q.days.to}` : sql``}
      order by user_id, score desc, finished_at asc
    ) b order by score desc, finished_at asc`);
  return r.rows as { userId: string; score: number }[];
}

/** Each player's best standard run per game and day, for the Daily Set boards and the leagues. */
export async function dayBests(db: Db, q: { puzzles: readonly number[]; userIds?: readonly string[] }): Promise<{ userId: string; gameId: string; puzzle: number; score: number }[]> {
  if (!q.puzzles.length || (q.userIds && !q.userIds.length)) return [];
  const r = await db.execute(sql`
    select user_id as "userId", game_id as "gameId", puzzle, max(score) as score
    from attempt
    where puzzle in (${list(q.puzzles)}) and variant = '' and status = 'counted' and score is not null
      ${q.userIds ? sql`and user_id in (${list(q.userIds)})` : sql``}
    group by user_id, game_id, puzzle
    order by min(finished_at) asc`);
  return r.rows as { userId: string; gameId: string; puzzle: number; score: number }[];
}
