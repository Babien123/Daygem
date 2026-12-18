import { me, providers } from "@/server/accounts";
import { getDb } from "@/server/db/client";
import { currentUserId, json, noServer } from "@/server/http";

/** Who am I: guest or saved account, plus which ways of saving are switched on. */
export async function GET(req: Request) {
  const db = getDb();
  if (!db) return noServer();
  const userId = await currentUserId(req);
  if (!userId) return json({ saved: false, email: null, name: "", ageOk: false, providers: providers(), session: false });
  return json({ ...(await me(db, userId)), session: true });
}
