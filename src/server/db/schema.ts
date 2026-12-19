import { sql } from "drizzle-orm";
import { boolean, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

/*
 * Daygem's database. The first four tables are Better Auth's (names and columns as it expects);
 * the rest are ours. Change this file, then run `npm run db:generate` to write a migration.
 */

// ---------- Better Auth ----------

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  /** Guest accounts made on first play (Better Auth anonymous plugin). */
  isAnonymous: boolean("is_anonymous").default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ---------- Daygem ----------

/** Public face of a player. One row per user, made on first contact. */
export const profile = pgTable("profile", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  /** Public display name on the leaderboards. Not unique: ranks never depend on it. */
  name: text("name").notNull().default(""),
  /** Minutes east of UTC, as last reported by the player's browser. */
  tzOffset: integer("tz_offset").notNull().default(0),
  /** When local history was uploaded, so it happens once. */
  importedAt: timestamp("imported_at", { withTimezone: true }),
  /** When the player said they are 13 or older (asked only before saving with email or Google). */
  ageOkAt: timestamp("age_ok_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * One play. Daily attempts are created by the server when the player presses Play and finished by
 * a second call; status says whether the result counts.
 *   started   created, not finished (a reload doesn't start another)
 *   counted   finished and plausible: goes on leaderboards
 *   flagged   finished but implausible (too fast, impossible score): kept, never ranked
 *   imported  uploaded from the player's local history before the server existed: never ranked
 *   practice  a practice or ghost run (mode says which), recorded for the admin page: never ranked
 */
export const attempt = pgTable(
  "attempt",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    gameId: text("game_id").notNull(),
    mode: text("mode").notNull(), // "daily" for now
    puzzle: integer("puzzle"),
    seed: text("seed").notNull(),
    status: text("status").notNull(),
    flagReason: text("flag_reason"),
    score: integer("score"),
    rounds: jsonb("rounds"),
    durationMs: integer("duration_ms"),
    timeline: jsonb("timeline"),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("attempt_one_daily").on(t.userId, t.gameId, t.puzzle).where(sql`${t.mode} = 'daily'`),
    index("attempt_board_idx").on(t.puzzle, t.gameId, t.status),
  ],
);

/**
 * Daily Set picked by hand on the admin page: one row per calendar date (YYYY-MM-DD), three game
 * ids in slot order. A row wins over src/platform/fixed-daily.ts and the automatic rotation.
 */
export const dailyPick = pgTable("daily_pick", {
  dateKey: text("date_key").primaryKey(),
  games: jsonb("games").$type<string[]>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
