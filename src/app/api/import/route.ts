import { importHistory } from "@/server/attempts";
import { getDb } from "@/server/db/client";
import { bad, currentUserId, json, noServer, readJson } from "@/server/http";

/** One-time upload of the player's local daily history. Body: { results: [...] }. */
export async function POST(req: Request) {
  const db = getDb();
  if (!db) return noServer();
  const userId = await currentUserId(req);
  if (!userId) return bad("no-session", 401);
  let body: { results?: unknown };
  try {
    body = (await readJson(req, 1_000_000)) as { results?: unknown };
  } catch {
    return bad("bad-json");
  }
  const r = await importHistory(db, userId, body?.results);
  if ("error" in r) return bad(r.error, r.status);
  return json(r);
}
