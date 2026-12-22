import { sql } from "drizzle-orm";
import type { Db } from "./db/client";

/**
 * Where one player stands, all time, in every game they have a counted score in (standard variant):
 * the number of players with a better best, plus one. For the small place badge on a game's poster.
 */
export async function myPlaces(db: Db, userId: string): Promise<Record<string, { rank: number; players: number }>> {
  const r = await db.execute(sql`
    with best as (
      select game_id, user_id, max(score) as s
      from attempt
      where variant = '' and status = 'counted' and score is not null
        and game_id in (select distinct game_id from attempt where user_id = ${userId} and variant = '' and status = 'counted' and score is not null)
      group by game_id, user_id
    )
    select m.game_id as "gameId", (1 + count(*) filter (where o.s > m.s))::int as rank, count(*)::int as players
    from best m join best o on o.game_id = m.game_id
    where m.user_id = ${userId}
    group by m.game_id, m.s`);
  const out: Record<string, { rank: number; players: number }> = {};
  for (const row of r.rows as { gameId: string; rank: number; players: number }[]) out[row.gameId] = { rank: row.rank, players: row.players };
  return out;
}
