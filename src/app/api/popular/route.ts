import { getDb } from "@/server/db/client";
import { noServer } from "@/server/http";
import { playStats, POPULAR_DAYS } from "@/server/popular";

/**
 * GET /api/popular: { days, counts, trend } (per game id; see playStats). The same for everyone, so
 * the CDN keeps it for 10 minutes and the database is asked a few times an hour at most.
 */
export async function GET() {
  const db = getDb();
  if (!db) return noServer();
  const stats = await playStats(db);
  return Response.json({ days: POPULAR_DAYS, ...stats }, { headers: { "Cache-Control": "public, max-age=300, s-maxage=600, stale-while-revalidate=3600" } });
}
