import { getDb } from "@/server/db/client";
import { loadPicks } from "@/server/daily-picks";
import { json, noServer } from "@/server/http";

export const dynamic = "force-dynamic";

/** GET /api/daily-picks: the Daily Sets picked on the admin page, { "YYYY-MM-DD": [3 game ids] }. */
export async function GET() {
  const db = getDb();
  if (!db) return noServer();
  return json({ picks: await loadPicks(db) });
}
