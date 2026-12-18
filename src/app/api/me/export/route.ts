import { exportData } from "@/server/accounts";
import { getDb } from "@/server/db/client";
import { bad, currentUserId, noServer } from "@/server/http";

/** GDPR: everything stored about you, as a JSON download. */
export async function GET(req: Request) {
  const db = getDb();
  if (!db) return noServer();
  const userId = await currentUserId(req);
  if (!userId) return bad("no-session", 401);
  const data = await exportData(db, userId);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="daygem-my-data-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
