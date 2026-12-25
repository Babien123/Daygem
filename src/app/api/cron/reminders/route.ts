import { getDb } from "@/server/db/client";
import { bad, json, noServer } from "@/server/http";
import { sendDueReminders } from "@/server/reminders";

export const maxDuration = 60;

/**
 * Sends the daily reminders that are due. Called by Vercel every hour: the free plan runs each cron
 * job once a day, so vercel.json lists one per hour.
 *
 * Calling it by hand does no harm (it only sends what is due, once), so it works without a secret.
 * Set CRON_SECRET in Vercel to close it to everyone else.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) return bad("unauthorized", 401);
  const db = getDb();
  if (!db) return noServer();
  const count = await sendDueReminders(db);
  console.log("reminders", JSON.stringify(count));
  return json(count);
}
