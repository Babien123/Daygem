import { getDb } from "@/server/db/client";
import { bad, currentUserId, json, noServer, readJson } from "@/server/http";
import { vapidKeys } from "@/server/push";
import { removeReminder, saveReminder } from "@/server/reminders";

/** GET: the site's public key, which a browser needs to subscribe. */
export async function GET() {
  const keys = getDb() && vapidKeys();
  return keys ? json({ key: keys.publicKey }) : noServer();
}

const readBody = async (req: Request) => ((await readJson(req, 8_000).catch(() => null)) ?? {}) as Record<string, unknown>;

/** POST { endpoint, p256dh, auth, timeZone, hour }: turns the daily reminder on for this browser, or moves its time. */
export async function POST(req: Request) {
  const db = getDb();
  if (!db) return noServer();
  const userId = await currentUserId(req);
  if (!userId) return bad("no-session", 401);
  const r = await saveReminder(db, userId, await readBody(req));
  return "error" in r ? bad(r.error) : json(r);
}

/** DELETE { endpoint }: turns it off. */
export async function DELETE(req: Request) {
  const db = getDb();
  if (!db) return noServer();
  const { endpoint } = await readBody(req);
  if (typeof endpoint !== "string") return bad("bad-endpoint");
  await removeReminder(db, endpoint);
  return json({ ok: true });
}
