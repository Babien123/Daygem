import { getDb } from "@/server/db/client";
import { bad, currentUserId, json, noServer, readJson } from "@/server/http";
import { saveRating } from "@/server/ratings";

/** A star rating from the results screen. Body: { gameId, stars (1-5), plays? }. */
export async function POST(req: Request) {
  const db = getDb();
  if (!db) return noServer();
  const userId = await currentUserId(req);
  if (!userId) return bad("no-session", 401);
  let body: Record<string, unknown>;
  try {
    body = (await readJson(req, 1_000)) as Record<string, unknown>;
  } catch {
    return bad("bad-json");
  }
  const r = await saveRating(db, userId, body ?? {});
  if ("error" in r) return bad(r.error, r.status);
  return json(r);
}
