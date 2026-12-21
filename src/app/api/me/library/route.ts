import { getDb } from "@/server/db/client";
import { bad, currentUserId, json, noServer, readJson } from "@/server/http";
import { getLibrary, saveFavorites } from "@/server/library";

/** GET: your Favorites and Continue playing lists, from every device you've played on. */
export async function GET(req: Request) {
  const db = getDb();
  if (!db) return noServer();
  const userId = await currentUserId(req);
  if (!userId) return bad("no-session", 401);
  return json(await getLibrary(db, userId));
}

/** PUT { favorites: string[], at: ISO time of the change }: saves the list unless a newer one is stored. */
export async function PUT(req: Request) {
  const db = getDb();
  if (!db) return noServer();
  const userId = await currentUserId(req);
  if (!userId) return bad("no-session", 401);
  let body: Record<string, unknown>;
  try {
    body = ((await readJson(req, 16_000)) ?? {}) as Record<string, unknown>;
  } catch {
    return bad("bad-json");
  }
  const r = await saveFavorites(db, userId, body);
  if ("error" in r) return bad(r.error, r.status);
  return json(r);
}
