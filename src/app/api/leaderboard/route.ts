import { getDb } from "@/server/db/client";
import { bad, currentUserId, json, noServer } from "@/server/http";
import { leaderboard } from "@/server/leaderboard";

/** GET /api/leaderboard?board=daily|game|weekly&puzzle=N[&game=id]. Works without a session too. */
export async function GET(req: Request) {
  const db = getDb();
  if (!db) return noServer();
  const q = new URL(req.url).searchParams;
  const userId = await currentUserId(req).catch(() => null);
  const r = await leaderboard(db, { board: q.get("board"), puzzle: q.get("puzzle"), gameId: q.get("game") }, userId);
  if ("error" in r) return bad(r.error, r.status);
  return json(r);
}
