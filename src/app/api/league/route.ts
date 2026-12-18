import { getDb } from "@/server/db/client";
import { bad, currentUserId, json, noServer } from "@/server/http";
import { leagueFor } from "@/server/leagues";
import { livePuzzles } from "@/server/rules";

/** GET /api/league?puzzle=N: your league group this week (or month), with its real players' scores. */
export async function GET(req: Request) {
  const db = getDb();
  if (!db) return noServer();
  const userId = await currentUserId(req);
  if (!userId) return bad("no-session", 401);
  const puzzle = Number(new URL(req.url).searchParams.get("puzzle"));
  if (!Number.isInteger(puzzle) || puzzle < 1 || puzzle > Math.max(...livePuzzles(new Date()))) return bad("bad-puzzle");
  return json(await leagueFor(db, userId, puzzle));
}
