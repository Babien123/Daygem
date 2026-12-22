import { getDb } from "@/server/db/client";
import { bad, currentUserId, json, noServer } from "@/server/http";
import { leaderboard } from "@/server/leaderboard";

/**
 * GET /api/leaderboard?board=daily|weekly&puzzle=N, or
 *     /api/leaderboard?board=game&puzzle=N&game=id[&range=day|week|month|all|auto][&variant=hard@europe][&run=attemptId].
 * "auto" is today, or all time while few have played today; the answer's `range` says which.
 * Works without a session too.
 */
export async function GET(req: Request) {
  const db = getDb();
  if (!db) return noServer();
  const q = new URL(req.url).searchParams;
  const userId = await currentUserId(req).catch(() => null);
  const r = await leaderboard(db, { board: q.get("board"), puzzle: q.get("puzzle"), gameId: q.get("game"), range: q.get("range"), variant: q.get("variant"), run: q.get("run") }, userId);
  if ("error" in r) return bad(r.error, r.status);
  return json(r);
}
