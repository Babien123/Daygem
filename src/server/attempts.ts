import { and, eq, sql } from "drizzle-orm";
import { gameById } from "@/games/registry";
import { dailySeed } from "@/platform/daily";
import { isInSet } from "@/platform/schedule";
import type { Db } from "./db/client";
import { attempt, profile } from "./db/schema";
import { claimError, isValidTzOffset, judge, puzzleForOffset, type FinishClaim } from "./rules";

export type AttemptRow = typeof attempt.$inferSelect;
export type Failure = { error: string; status: number };
const fail = (error: string, status = 400): Failure => ({ error, status });

const newId = () => crypto.randomUUID();

export async function ensureProfile(db: Db, userId: string, tzOffset?: number) {
  await db
    .insert(profile)
    .values({ userId, tzOffset: tzOffset ?? 0 })
    .onConflictDoUpdate({ target: profile.userId, set: tzOffset === undefined ? { userId } : { tzOffset } });
}

/**
 * Starts today's attempt at a daily game. Pressing Play again (or reloading) returns the same
 * attempt; a finished one comes back with its status so the client can show "already played".
 */
export async function startDaily(
  db: Db,
  userId: string,
  input: { gameId?: unknown; puzzle?: unknown; tzOffset?: unknown },
  now = new Date(),
): Promise<{ attempt: AttemptRow; created: boolean } | Failure> {
  const { gameId, puzzle, tzOffset } = input;
  if (typeof gameId !== "string" || !gameById(gameId)) return fail("unknown-game");
  if (typeof puzzle !== "number" || !Number.isInteger(puzzle)) return fail("bad-puzzle");
  if (!isValidTzOffset(tzOffset)) return fail("bad-tz");
  if (puzzleForOffset(now, tzOffset) !== puzzle) return fail("not-today", 409);
  if (!isInSet(puzzle, gameId)) return fail("not-in-set", 409);

  await ensureProfile(db, userId, tzOffset);
  const inserted = await db
    .insert(attempt)
    .values({ id: newId(), userId, gameId, mode: "daily", puzzle, seed: dailySeed(puzzle, gameId), status: "started", startedAt: now })
    .onConflictDoNothing()
    .returning();
  if (inserted[0]) return { attempt: inserted[0], created: true };
  const existing = await db
    .select()
    .from(attempt)
    .where(and(eq(attempt.userId, userId), eq(attempt.gameId, gameId), eq(attempt.puzzle, puzzle), eq(attempt.mode, "daily")));
  return { attempt: existing[0]!, created: false };
}

/** Finishes a started attempt. The result is stored either way; implausible ones are flagged. */
export async function finishAttempt(
  db: Db,
  userId: string,
  id: string,
  body: Partial<FinishClaim> & { timeline?: unknown },
  now = new Date(),
): Promise<{ attempt: AttemptRow } | Failure> {
  const err = claimError(body);
  if (err) return fail(err);
  const claim = body as FinishClaim;
  const [row] = await db.select().from(attempt).where(and(eq(attempt.id, id), eq(attempt.userId, userId)));
  if (!row) return fail("not-found", 404);
  if (row.status !== "started") return fail("already-finished", 409);

  const verdict = judge(claim, now.getTime() - row.startedAt.getTime());
  const timeline = Array.isArray(body.timeline) && body.timeline.length <= 400 ? body.timeline : null;
  const [updated] = await db
    .update(attempt)
    .set({
      status: verdict.status,
      flagReason: verdict.status === "flagged" ? verdict.reason : null,
      score: Math.round(claim.score),
      durationMs: Math.round(claim.durationMs),
      rounds: claim.rounds,
      timeline,
      finishedAt: now,
    })
    // Only a started row may finish: two racing requests can't both win.
    .where(and(eq(attempt.id, id), eq(attempt.status, "started")))
    .returning();
  if (!updated) return fail("already-finished", 409);
  return { attempt: updated };
}

export interface ImportedResult {
  gameId: string;
  puzzle: number;
  score: number;
  durationMs: number;
  finishedAt: string;
}

/**
 * Uploads a player's local daily history once. Imported results show in their own history but are
 * never ranked, because the server didn't see them being played. Returns how many rows were added.
 */
export async function importHistory(db: Db, userId: string, items: unknown, now = new Date()): Promise<{ added: number } | Failure> {
  if (!Array.isArray(items) || items.length > 5_000) return fail("bad-items");
  await ensureProfile(db, userId);
  const [p] = await db.select().from(profile).where(eq(profile.userId, userId));
  if (p?.importedAt) return { added: 0 };

  const rows = items.flatMap((r) => {
    const x = r as Partial<ImportedResult>;
    if (typeof x.gameId !== "string" || !gameById(x.gameId)) return [];
    if (typeof x.puzzle !== "number" || !Number.isInteger(x.puzzle) || x.puzzle < 1) return [];
    if (typeof x.score !== "number" || !Number.isFinite(x.score) || x.score < 0) return [];
    const at = typeof x.finishedAt === "string" ? new Date(x.finishedAt) : null;
    const finishedAt = at && !Number.isNaN(at.getTime()) && at <= now ? at : now;
    return [
      {
        id: newId(),
        userId,
        gameId: x.gameId,
        mode: "daily",
        puzzle: x.puzzle,
        seed: dailySeed(x.puzzle, x.gameId),
        status: "imported",
        score: Math.round(x.score),
        durationMs: typeof x.durationMs === "number" && Number.isFinite(x.durationMs) ? Math.round(x.durationMs) : null,
        startedAt: finishedAt,
        finishedAt,
      },
    ];
  });
  let added = 0;
  if (rows.length) {
    const res = await db.insert(attempt).values(rows).onConflictDoNothing().returning({ id: attempt.id });
    added = res.length;
  }
  await db.update(profile).set({ importedAt: now }).where(eq(profile.userId, userId));
  return { added };
}

/** The player's own daily attempts, newest first (for syncing a fresh device later). */
export async function myDailies(db: Db, userId: string, limit = 200) {
  return db
    .select()
    .from(attempt)
    .where(and(eq(attempt.userId, userId), eq(attempt.mode, "daily")))
    .orderBy(sql`${attempt.puzzle} desc`)
    .limit(limit);
}
