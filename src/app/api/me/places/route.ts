import { getDb } from "@/server/db/client";
import { bad, currentUserId, json, noServer } from "@/server/http";
import { myPlaces } from "@/server/places";

/** GET: { places: { [gameId]: { rank, players } } }, your all-time place in every game you have a score in. */
export async function GET(req: Request) {
  const db = getDb();
  if (!db) return noServer();
  const userId = await currentUserId(req);
  if (!userId) return bad("no-session", 401);
  return json({ places: await myPlaces(db, userId) });
}
