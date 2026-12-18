import { startDaily } from "@/server/attempts";
import { getDb } from "@/server/db/client";
import { bad, currentUserId, json, noServer, readJson } from "@/server/http";

/** Start (or resume) today's attempt at a daily game. Body: { gameId, puzzle, tzOffset }. */
export async function POST(req: Request) {
  const db = getDb();
  if (!db) return noServer();
  const userId = await currentUserId(req);
  if (!userId) return bad("no-session", 401);
  let body: Record<string, unknown>;
  try {
    body = (await readJson(req, 2_000)) as Record<string, unknown>;
  } catch {
    return bad("bad-json");
  }
  const r = await startDaily(db, userId, body ?? {});
  if ("error" in r) return bad(r.error, r.status);
  const a = r.attempt;
  return json({ id: a.id, status: a.status, seed: a.seed, created: r.created, score: a.score }, r.created ? 201 : 200);
}
