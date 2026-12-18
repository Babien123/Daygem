import { recordPlay } from "@/server/attempts";
import { getDb } from "@/server/db/client";
import { bad, currentUserId, json, noServer, readJson } from "@/server/http";

/** A finished practice or ghost run. Body: { gameId, mode, score, durationMs, difficulty?, puzzle? }. */
export async function POST(req: Request) {
  const db = getDb();
  if (!db) return noServer();
  const userId = await currentUserId(req);
  if (!userId) return bad("no-session", 401);
  let body: Record<string, unknown>;
  try {
    body = (await readJson(req, 4_000)) as Record<string, unknown>;
  } catch {
    return bad("bad-json");
  }
  const r = await recordPlay(db, userId, body ?? {});
  if ("error" in r) return bad(r.error, r.status);
  return json(r, 201);
}
