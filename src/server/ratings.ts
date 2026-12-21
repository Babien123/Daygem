import { sql } from "drizzle-orm";
import { gameById } from "@/games/registry";
import type { Db } from "./db/client";
import { gameRating } from "./db/schema";
import type { Failure } from "./attempts";


/** Saves (or replaces) one player's stars for one game. Body: { gameId, stars, plays? }. */
export async function saveRating(db: Db, userId: string, body: { gameId?: unknown; stars?: unknown; plays?: unknown }, now = new Date()): Promise<{ ok: true } | Failure> {
  const { gameId, stars } = body;
  if (typeof gameId !== "string" || !gameById(gameId)) return { error: "unknown-game", status: 400 };
  if (typeof stars !== "number" || !Number.isInteger(stars) || stars < 1 || stars > 5) return { error: "bad-stars", status: 400 };
  const plays = typeof body.plays === "number" && Number.isInteger(body.plays) && body.plays >= 0 ? Math.min(body.plays, 100_000) : 0;
  await db
    .insert(gameRating)
    .values({ userId, gameId, stars, plays, createdAt: now, updatedAt: now })
    .onConflictDoUpdate({ target: [gameRating.userId, gameRating.gameId], set: { stars, plays, updatedAt: now } });
  return { ok: true };
}

export interface RatingRow {
  gameId: string;
  ratings: number;
  average: number;
  /** How many gave 1, 2, 3, 4 and 5 stars. */
  counts: [number, number, number, number, number];
  /** Ratings given or changed in the last 30 days. */
  recent: number;
}

/** Every rated game, best average first (games with few ratings still listed, sorted by count within ties). */
export async function ratingsOverview(db: Db): Promise<RatingRow[]> {
  const res = await db.execute(sql`
    select game_id as "gameId", count(*)::int as "ratings", round(avg(stars)::numeric, 2)::float as "average",
      count(*) filter (where stars = 1)::int as "s1", count(*) filter (where stars = 2)::int as "s2",
      count(*) filter (where stars = 3)::int as "s3", count(*) filter (where stars = 4)::int as "s4",
      count(*) filter (where stars = 5)::int as "s5",
      count(*) filter (where updated_at > now() - interval '30 days')::int as "recent"
    from game_rating group by game_id order by 3 desc, 2 desc`);
  return (res.rows as Record<string, number | string>[]).map((r) => ({
    gameId: String(r.gameId),
    ratings: Number(r.ratings),
    average: Number(r.average),
    counts: [Number(r.s1), Number(r.s2), Number(r.s3), Number(r.s4), Number(r.s5)],
    recent: Number(r.recent),
  }));
}
