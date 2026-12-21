import { and, eq, sql } from "drizzle-orm";
import { gameById } from "@/games/registry";
import { dailySeed } from "@/platform/daily";
import { isInSet } from "@/platform/schedule";
import { variantOf } from "@/platform/variant";
import { loadPicks } from "./daily-picks";
import type { Db } from "./db/client";
import { attempt, profile } from "./db/schema";
import { claimError, type GameStats, isValidTzOffset, judge, MIN_STATS, outlierReason, puzzleForOffset, type FinishClaim, type Verdict } from "./rules";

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
  await loadPicks(db, { now });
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

/** Ranked runs a player may start in 24 hours: far above any human day, low enough to stop a script. */
export const MAX_RUNS_PER_DAY = 1000;

/**
 * Starts any other run: free play, or another go at a daily after the shared puzzle. It counts for
 * the player's current day; the boards show the best one. Runs left unfinished are cleared away.
 */
export async function startRun(
  db: Db,
  userId: string,
  input: { gameId?: unknown; tzOffset?: unknown; difficulty?: unknown; theme?: unknown },
  now = new Date(),
): Promise<{ attempt: AttemptRow } | Failure> {
  const { gameId, tzOffset, difficulty, theme } = input;
  const game = typeof gameId === "string" ? gameById(gameId) : undefined;
  if (!game) return fail("unknown-game");
  if (!isValidTzOffset(tzOffset)) return fail("bad-tz");
  const variant = variantOf(game, { difficulty, theme });
  if (variant === null) return fail("bad-variant");
  const dayAgo = new Date(now.getTime() - 86_400_000);
  const [{ n } = { n: 0 }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(attempt)
    .where(and(eq(attempt.userId, userId), sql`${attempt.startedAt} > ${dayAgo}`));
  if (n >= MAX_RUNS_PER_DAY) return fail("too-many", 429);
  await ensureProfile(db, userId, tzOffset);
  await db.delete(attempt).where(and(eq(attempt.userId, userId), eq(attempt.mode, "practice"), eq(attempt.status, "started"), sql`${attempt.startedAt} < ${dayAgo}`));
  const [row] = await db
    .insert(attempt)
    .values({ id: newId(), userId, gameId: game.id, mode: "practice", puzzle: puzzleForOffset(now, tzOffset), variant, seed: "practice", status: "started", startedAt: now })
    .returning();
  return { attempt: row! };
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

  let verdict: Verdict = judge(claim, now.getTime() - row.startedAt.getTime());
  if (verdict.status === "counted") {
    let stats = await gameStats(db, row.gameId, now, row.variant);
    // A difficulty or theme few have played is judged by the game's standard runs.
    if (row.variant && (stats?.n ?? 0) < MIN_STATS) stats = await gameStats(db, row.gameId, now);
    const reason = outlierReason(claim.score, claim.durationMs, stats);
    if (reason) verdict = { status: "review", reason };
  }
  const timeline = Array.isArray(body.timeline) && body.timeline.length <= 400 ? body.timeline : null;
  const [updated] = await db
    .update(attempt)
    .set({
      status: verdict.status,
      flagReason: verdict.status === "counted" ? null : verdict.reason,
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

/** Ghost runs, and free play the server didn't see start: recorded for the admin page only. Never ranked. */
export const MAX_PLAYS_PER_DAY = 300;

export async function recordPlay(
  db: Db,
  userId: string,
  body: { gameId?: unknown; mode?: unknown; score?: unknown; durationMs?: unknown; difficulty?: unknown; puzzle?: unknown },
  now = new Date(),
): Promise<{ id: string } | Failure> {
  const { gameId, mode, score, durationMs } = body;
  if (typeof gameId !== "string" || !gameById(gameId)) return fail("unknown-game");
  if (mode !== "practice" && mode !== "ghost") return fail("bad-mode");
  if (typeof score !== "number" || !Number.isFinite(score) || score < 0) return fail("bad-score");
  if (typeof durationMs !== "number" || !Number.isFinite(durationMs) || durationMs < 0) return fail("bad-duration");
  const [{ n } = { n: 0 }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(attempt)
    .where(and(eq(attempt.userId, userId), eq(attempt.status, "practice"), sql`${attempt.startedAt} > ${new Date(now.getTime() - 86_400_000)}`));
  if (n >= MAX_PLAYS_PER_DAY) return fail("too-many", 429);
  await ensureProfile(db, userId);
  const id = newId();
  const difficulty = typeof body.difficulty === "string" && ["easy", "normal", "hard"].includes(body.difficulty) ? body.difficulty : null;
  const puzzle = mode === "ghost" && typeof body.puzzle === "number" && Number.isInteger(body.puzzle) ? body.puzzle : null;
  await db.insert(attempt).values({
    id,
    userId,
    gameId,
    mode,
    puzzle,
    seed: difficulty ? `${mode}:${difficulty}` : mode,
    status: "practice",
    score: Math.round(score),
    durationMs: Math.round(durationMs),
    startedAt: new Date(now.getTime() - Math.round(durationMs)),
    finishedAt: now,
  });
  return { id };
}

/** A game's counted runs over the last 60 days (one variant), for the outlier check. */
export async function gameStats(db: Db, gameId: string, now = new Date(), variant = ""): Promise<GameStats | null> {
  const r = await db.execute(sql`
    select count(*)::int as n,
           coalesce(percentile_cont(0.5) within group (order by score), 0)::float as median,
           coalesce(percentile_cont(0.99) within group (order by score), 0)::float as p99,
           coalesce(percentile_cont(0.01) within group (order by duration_ms), 0)::float as "fastMs"
    from attempt
    where game_id = ${gameId} and variant = ${variant} and status = 'counted' and finished_at > ${new Date(now.getTime() - 60 * 86_400_000)}`);
  return (r.rows[0] as unknown as GameStats) ?? null;
}

/** Admin decision: count a held result, or keep it off the boards for good. A counted one can be taken off too. */
export async function reviewAttempt(db: Db, id: string, action: "approve" | "reject"): Promise<AttemptRow | null> {
  const [row] = await db
    .update(attempt)
    .set(action === "approve" ? { status: "counted", flagReason: null } : { status: "flagged" })
    .where(and(eq(attempt.id, id), action === "approve" ? eq(attempt.status, "review") : sql`${attempt.status} in ('review', 'counted')`))
    .returning();
  return row ?? null;
}

/** Admin: who leads each game's all-time boards, newest first, so a cheated score can be taken off. */
export async function boardLeaders(db: Db, limit = 60): Promise<AttemptRow[]> {
  const best = db
    .selectDistinctOn([attempt.gameId, attempt.variant])
    .from(attempt)
    .where(and(eq(attempt.status, "counted"), sql`${attempt.score} is not null`))
    .orderBy(attempt.gameId, attempt.variant, sql`${attempt.score} desc`, attempt.finishedAt)
    .as("best");
  return db.select().from(best).orderBy(sql`${best.finishedAt} desc`).limit(limit);
}

export async function toReview(db: Db, limit = 50) {
  return db.select().from(attempt).where(eq(attempt.status, "review")).orderBy(sql`${attempt.finishedAt} desc`).limit(limit);
}
