import { confirmAge } from "@/server/accounts";
import { getDb } from "@/server/db/client";
import { bad, currentUserId, json, noServer, readJson } from "@/server/http";

/** POST { over13: true }: asked only before saving with email or Google. */
export async function POST(req: Request) {
  const db = getDb();
  if (!db) return noServer();
  const userId = await currentUserId(req);
  if (!userId) return bad("no-session", 401);
  let body: { over13?: unknown };
  try {
    body = (await readJson(req, 200)) as { over13?: unknown };
  } catch {
    return bad("bad-json");
  }
  if (body?.over13 !== true) return bad("under-13", 403);
  await confirmAge(db, userId);
  return json({ ok: true });
}
