import { eq, gte } from "drizzle-orm";
import { setPicks } from "@/platform/daily-picks";
import { cleanPicks, DATE_KEY, isValidTrio } from "@/platform/pick-rules";
import type { Db } from "./db/client";
import { dailyPick } from "./db/schema";

/** Today's date in Stockholm (the admin's day). */
export function stockholmToday(now = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" }).format(now);
}

const addDays = (dateKey: string, n: number) => {
  const d = new Date(`${dateKey}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Picks from two weeks back (weekly boards look back) onward. */
async function readPicks(db: Db, now: Date) {
  const rows = await db.select().from(dailyPick).where(gte(dailyPick.dateKey, addDays(stockholmToday(now), -14)));
  return cleanPicks(Object.fromEntries(rows.map((r) => [r.dateKey, r.games])));
}

const CACHE_MS = 15_000;
let cached: { at: number; picks: ReturnType<typeof cleanPicks> } | null = null;

/**
 * Loads the admin's picks into the shared schedule. Call before anything that asks which games are
 * in a day's set. Cached for a few seconds per server instance; a failed read keeps the last picks.
 */
export async function loadPicks(db: Db, opts: { fresh?: boolean; now?: Date } = {}) {
  const now = opts.now ?? new Date();
  if (!opts.fresh && cached && now.getTime() - cached.at < CACHE_MS) return cached.picks;
  try {
    const picks = await readPicks(db, now);
    cached = { at: now.getTime(), picks };
    setPicks(picks);
    return picks;
  } catch (e) {
    console.error("daily picks: read failed", e);
    return cached?.picks ?? {};
  }
}

/** Saves (or with games = null, clears) the pick for one date. Only today (Stockholm) or later. */
export async function savePick(db: Db, dateKey: unknown, games: unknown, now = new Date()): Promise<{ ok: true } | { error: string }> {
  if (typeof dateKey !== "string" || !DATE_KEY.test(dateKey)) return { error: "bad-date" };
  if (dateKey < stockholmToday(now)) return { error: "past-date" };
  if (games === null) {
    await db.delete(dailyPick).where(eq(dailyPick.dateKey, dateKey));
  } else {
    if (!isValidTrio(games)) return { error: "bad-games" };
    await db
      .insert(dailyPick)
      .values({ dateKey, games, updatedAt: now })
      .onConflictDoUpdate({ target: dailyPick.dateKey, set: { games, updatedAt: now } });
  }
  await loadPicks(db, { fresh: true, now });
  return { ok: true };
}

/** For tests. */
export function resetPicksCache() {
  cached = null;
  setPicks({});
}
