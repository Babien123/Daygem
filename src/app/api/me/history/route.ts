import { myHistory } from "@/server/accounts";
import { getDb } from "@/server/db/client";
import { bad, currentUserId, json, noServer } from "@/server/http";

/** Your daily results on the server, so a newly signed-in device can show them. */
export async function GET(req: Request) {
  const db = getDb();
  if (!db) return noServer();
  const userId = await currentUserId(req);
  if (!userId) return bad("no-session", 401);
  return json({ results: await myHistory(db, userId) });
}
