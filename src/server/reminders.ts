import { and, eq, inArray, lte, sql } from "drizzle-orm";
import { gameById } from "@/games/registry";
import { puzzleNumberFor } from "@/platform/daily";
import { dateKeyIn, isReminderHour, isTimeZone, nextReminder } from "@/platform/reminder-time";
import { gamesForPuzzle } from "@/platform/schedule";
import { loadPicks } from "./daily-picks";
import type { Db } from "./db/client";
import { attempt, pushReminder } from "./db/schema";
import { isPushEndpoint, type PushMessage, type PushOutcome, type PushTarget, sendPush } from "./push";

/** The daily reminder: who wants it, when, and sending it. */

/** Browsers one player can have reminders in. The oldest gives way. */
const MAX_PER_PLAYER = 10;
/** A reminder this late (the scheduler was down) is skipped rather than sent at an odd hour. */
const TOO_LATE_MS = 3 * 3_600_000;
const BATCH = 100;

const KEY = /^[A-Za-z0-9_-]+={0,2}$/;
const isKey = (v: unknown, bytes: number): v is string => typeof v === "string" && v.length < 200 && KEY.test(v) && Buffer.from(v, "base64url").length === bytes;

/** Turns the reminder on for a browser, or changes its time. */
export async function saveReminder(db: Db, userId: string, body: Record<string, unknown>, now = new Date()): Promise<{ hour: number } | { error: string }> {
  const { endpoint, p256dh, auth, timeZone, hour } = body;
  if (!isPushEndpoint(endpoint)) return { error: "unknown-push-service" };
  if (!isKey(p256dh, 65) || !isKey(auth, 16)) return { error: "bad-keys" };
  if (!isTimeZone(timeZone)) return { error: "bad-time-zone" };
  if (!isReminderHour(hour)) return { error: "bad-hour" };
  const row = { userId, p256dh, auth, timeZone, hour, nextAt: nextReminder(now, timeZone, hour) };
  await db.insert(pushReminder).values({ endpoint, ...row, createdAt: now }).onConflictDoUpdate({ target: pushReminder.endpoint, set: row });
  await db.execute(sql`
    delete from push_reminder where user_id = ${userId} and endpoint in (
      select endpoint from push_reminder where user_id = ${userId} order by created_at desc offset ${MAX_PER_PLAYER})`);
  return { hour };
}

/** Turns it off. The endpoint is a secret only that browser and we know, so it is proof enough. */
export async function removeReminder(db: Db, endpoint: string) {
  await db.delete(pushReminder).where(eq(pushReminder.endpoint, endpoint));
}

/** "Outline, Echo and Flinch" */
const listed = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);

export function reminderMessage(puzzle: number): PushMessage {
  const names = gamesForPuzzle(puzzle).map((id) => gameById(id)?.title ?? id);
  return { title: "Today's games are out", body: names.length ? `${listed(names)}. New until midnight.` : "New until midnight.", url: "/" };
}

/**
 * Sends every reminder that is due. Safe to call at any time and any number of times: each row's
 * next time is moved to tomorrow before its message goes out, so nobody is reminded twice a day.
 * Players who already finished today's set are left alone.
 */
export async function sendDueReminders(
  db: Db,
  { now = new Date(), send = sendPush, budgetMs = 45_000 }: { now?: Date; send?: (to: PushTarget, m: PushMessage) => Promise<PushOutcome>; budgetMs?: number } = {},
) {
  const count = { sent: 0, skipped: 0, gone: 0, failed: 0 };
  const stopAt = Date.now() + budgetMs;
  await loadPicks(db, { now });
  while (Date.now() < stopAt) {
    const due = await db.select().from(pushReminder).where(lte(pushReminder.nextAt, now)).orderBy(pushReminder.nextAt).limit(BATCH);
    if (!due.length) break;
    await Promise.all(
      due.map(async (r) => {
        // Claim it. If another call was faster, its next time has changed and nothing matches.
        const claimed = await db
          .update(pushReminder)
          .set({ nextAt: nextReminder(now, r.timeZone, r.hour) })
          .where(and(eq(pushReminder.endpoint, r.endpoint), eq(pushReminder.nextAt, r.nextAt)))
          .returning({ endpoint: pushReminder.endpoint });
        if (!claimed.length) return;
        const puzzle = puzzleNumberFor(dateKeyIn(now, r.timeZone));
        if (now.getTime() - r.nextAt.getTime() > TOO_LATE_MS || (await finishedSet(db, r.userId, puzzle))) {
          count.skipped++;
          return;
        }
        const outcome = await send(r, reminderMessage(puzzle));
        count[outcome]++;
        if (outcome === "gone") await removeReminder(db, r.endpoint);
      }),
    );
  }
  return count;
}

async function finishedSet(db: Db, userId: string, puzzle: number): Promise<boolean> {
  const games = gamesForPuzzle(puzzle);
  if (!games.length) return false;
  const [r] = await db
    .select({ n: sql<number>`count(distinct ${attempt.gameId})::int` })
    .from(attempt)
    .where(and(eq(attempt.userId, userId), eq(attempt.mode, "daily"), eq(attempt.puzzle, puzzle), inArray(attempt.gameId, games), sql`${attempt.finishedAt} is not null`));
  return (r?.n ?? 0) >= games.length;
}
