import { getDb } from "@/server/db/client";
import { bad, currentUserId, json, noServer, readJson } from "@/server/http";
import { setProfileName } from "@/server/leaderboard";

/** POST { name }: the name other players see on the leaderboards. */
export async function POST(req: Request) {
  const db = getDb();
  if (!db) return noServer();
  const userId = await currentUserId(req);
  if (!userId) return bad("no-session", 401);
  let body: { name?: unknown };
  try {
    body = (await readJson(req, 1_000)) as { name?: unknown };
  } catch {
    return bad("bad-json");
  }
  const r = await setProfileName(db, userId, body?.name);
  if ("error" in r) return bad(r.error, r.status);
  return json(r);
}
