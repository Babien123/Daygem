import { and, eq, sql } from "drizzle-orm";
import type { Db } from "./db/client";
import { attempt, gameRating, profile, pushReminder, user } from "./db/schema";
import { mergeFavorites } from "./library";

/**
 * Saved accounts (stage 3). Everyone starts as a guest. Saving with an email link or Google turns
 * the guest into a real account; if that account already existed (signing in on a second device),
 * the guest's plays are merged into it.
 */

/** Which ways of saving are switched on. Each needs its keys in the environment. */
export function providers() {
  return {
    email: Boolean(process.env.RESEND_API_KEY),
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  };
}

/**
 * Moves a guest's plays and profile to the account they just signed in to. When both played the
 * same daily, the guest's becomes an ordinary run (one daily per game and day); the best still counts.
 */
export async function mergeGuestInto(db: Db, guestId: string, accountId: string) {
  if (guestId === accountId) return;
  await db.transaction(async (tx) => {
    await tx.execute(sql`
      update attempt g set mode = 'practice'
      where g.user_id = ${guestId} and g.mode = 'daily'
        and exists (select 1 from attempt a where a.user_id = ${accountId} and a.mode = 'daily' and a.game_id = g.game_id and a.puzzle = g.puzzle)`);
    await tx.update(attempt).set({ userId: accountId }).where(eq(attempt.userId, guestId));
    // League places: the account keeps its own group in a period both were in; otherwise it takes the guest's.
    await tx.execute(sql`
      delete from league_member g
      where g.user_id = ${guestId}
        and exists (select 1 from league_member a where a.user_id = ${accountId} and a.period = g.period)`);
    await tx.execute(sql`update league_member set user_id = ${accountId} where user_id = ${guestId}`);
    // Ratings: one per game; the newer of the two wins.
    await tx.execute(sql`
      delete from game_rating a using game_rating g
      where a.user_id = ${accountId} and g.user_id = ${guestId} and a.game_id = g.game_id and g.updated_at > a.updated_at`);
    await tx.execute(sql`
      delete from game_rating g using game_rating a
      where g.user_id = ${guestId} and a.user_id = ${accountId} and a.game_id = g.game_id`);
    await tx.execute(sql`update game_rating set user_id = ${accountId} where user_id = ${guestId}`);
    // This browser's daily reminder belongs to the account now.
    await tx.update(pushReminder).set({ userId: accountId }).where(eq(pushReminder.userId, guestId));

    const [g] = await tx.select().from(profile).where(eq(profile.userId, guestId));
    if (!g) return;
    const [a] = await tx.select().from(profile).where(eq(profile.userId, accountId));
    if (!a) {
      await tx.update(profile).set({ userId: accountId }).where(eq(profile.userId, guestId));
      return;
    }
    await tx
      .update(profile)
      .set({
        name: a.name || g.name,
        ageOkAt: a.ageOkAt ?? g.ageOkAt,
        importedAt: a.importedAt ?? g.importedAt,
        // Both devices' hearts survive; the merged list is the newest, so every device takes it.
        favorites: mergeFavorites(a.favorites, g.favorites),
        favoritesAt: new Date(),
      })
      .where(eq(profile.userId, accountId));
    await tx.delete(profile).where(eq(profile.userId, guestId));
  });
}

export async function me(db: Db, userId: string) {
  const [u] = await db.select().from(user).where(eq(user.id, userId));
  const [p] = await db.select().from(profile).where(eq(profile.userId, userId));
  return {
    saved: Boolean(u && !u.isAnonymous),
    email: u && !u.isAnonymous ? u.email : null,
    name: p?.name ?? "",
    ageOk: Boolean(p?.ageOkAt),
    providers: providers(),
  };
}

/** The player says they are 13 or older. */
export async function confirmAge(db: Db, userId: string, now = new Date()) {
  await db.insert(profile).values({ userId, ageOkAt: now }).onConflictDoUpdate({ target: profile.userId, set: { ageOkAt: now } });
}

/** Everything stored about a player, for "Download my data". */
export async function exportData(db: Db, userId: string) {
  const [u] = await db.select().from(user).where(eq(user.id, userId));
  const [p] = await db.select().from(profile).where(eq(profile.userId, userId));
  const plays = await db.select().from(attempt).where(eq(attempt.userId, userId)).orderBy(attempt.startedAt);
  const ratings = await db.select().from(gameRating).where(eq(gameRating.userId, userId)).orderBy(gameRating.gameId);
  const reminders = await db
    .select({ endpoint: pushReminder.endpoint, timeZone: pushReminder.timeZone, hour: pushReminder.hour, createdAt: pushReminder.createdAt })
    .from(pushReminder)
    .where(eq(pushReminder.userId, userId));
  return {
    exportedAt: new Date().toISOString(),
    account: u ? { id: u.id, email: u.isAnonymous ? null : u.email, name: u.name, guest: Boolean(u.isAnonymous), createdAt: u.createdAt } : null,
    profile: p ?? null,
    plays: plays.map(({ userId: _u, ...rest }) => rest),
    ratings: ratings.map(({ userId: _u, ...rest }) => rest),
    reminders,
  };
}

/** "Delete my account": the user row goes, and sessions, logins, profile and plays go with it. */
export async function deleteAccount(db: Db, userId: string) {
  await db.delete(user).where(eq(user.id, userId));
}

/**
 * Daily results kept on the server, so a second device can show your history after signing in: for
 * each daily you played, your best run of that game that day.
 */
export async function myHistory(db: Db, userId: string) {
  return db
    .selectDistinctOn([attempt.puzzle, attempt.gameId], { gameId: attempt.gameId, puzzle: attempt.puzzle, score: attempt.score, durationMs: attempt.durationMs, rounds: attempt.rounds, finishedAt: attempt.finishedAt, status: attempt.status })
    .from(attempt)
    .where(
      and(
        eq(attempt.userId, userId),
        sql`${attempt.score} is not null`,
        sql`((${attempt.mode} = 'daily' and ${attempt.status} in ('counted', 'flagged', 'imported'))
          or (${attempt.mode} = 'practice' and ${attempt.status} = 'counted' and ${attempt.variant} = ''
              and exists (select 1 from attempt d where d.user_id = ${userId} and d.mode = 'daily' and d.score is not null and d.game_id = ${attempt.gameId} and d.puzzle = ${attempt.puzzle})))`,
      ),
    )
    .orderBy(sql`${attempt.puzzle} desc`, attempt.gameId, sql`${attempt.score} desc`)
    .limit(1000);
}

/** Admin: put a player's name back to "Player XXXX". */
export async function resetName(db: Db, userId: string) {
  await db.update(profile).set({ name: "" }).where(eq(profile.userId, userId));
}

/** Admin: players who picked a name, newest first, so a bad one can be reset. */
export async function namedPlayers(db: Db, limit = 100) {
  return db
    .select({ userId: profile.userId, name: profile.name, createdAt: profile.createdAt, saved: sql<boolean>`not coalesce(${user.isAnonymous}, false)` })
    .from(profile)
    .innerJoin(user, eq(user.id, profile.userId))
    .where(sql`${profile.name} <> ''`)
    .orderBy(sql`${profile.createdAt} desc`)
    .limit(limit);
}
