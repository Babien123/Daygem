import { sql } from "drizzle-orm";
import { bigserial, boolean, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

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
  /** Games the player hearted, newest first (synced from every device they play on). */
  favorites: jsonb("favorites").$type<string[]>().notNull().default([]),
  /** When the favourites last changed, so the newest list wins between devices. */
  favoritesAt: timestamp("favorites_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * One play. Runs are created by the server when the player presses Play and finished by a second
 * call; status says whether the result counts. Every counted run of a game can go on its boards, and
 * a player's best one is what shows (see bests.ts).
 *   started   created, not finished (a reload doesn't start another)
 *   counted   finished and plausible: goes on leaderboards
 *   flagged   finished but implausible (too fast, impossible score): kept, never ranked
 *   review    far outside what everyone else scores: held off the boards until the admin decides
 *   imported  uploaded from the player's local history before the server existed: never ranked
 *   practice  a ghost duel, or a run the server didn't see start: for the admin page, never ranked
 */
export const attempt = pgTable(
  "attempt",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    gameId: text("game_id").notNull(),
    /** "daily": the day's shared puzzle (once per game and day). "practice": every other run. "ghost": a duel. */
    mode: text("mode").notNull(),
    /** The day a run counts for, as a puzzle number (for a ghost: the puzzle raced). */
    puzzle: integer("puzzle"),
    /** Difficulty and theme when not the standard ones; each variant has its own boards (platform/variant.ts). */
    variant: text("variant").notNull().default(""),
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
    index("attempt_best_idx").on(t.gameId, t.variant, t.status, t.puzzle),
    index("attempt_user_idx").on(t.userId, t.startedAt),
  ],
);

/**
 * Real leagues (stage 4). A group holds up to 25 real players of one tier in one period (a week by
 * default); practice rivals fill the empty places on screen. Players join lazily when they finish
 * their first counted daily of the period. When a new period starts, a player's result in their last
 * group decides their new tier (top 5 up, bottom 5 down, idle players stay).
 */
export const leagueGroup = pgTable(
  "league_group",
  {
    id: text("id").primaryKey(),
    period: text("period").notNull(),
    tier: integer("tier").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("league_group_period_tier").on(t.period, t.tier)],
);

export const leagueMember = pgTable(
  "league_member",
  {
    period: text("period").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    groupId: text("group_id")
      .notNull()
      .references(() => leagueGroup.id, { onDelete: "cascade" }),
    tier: integer("tier").notNull(),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
    /** Filled in once the period is over: final place and what happened. */
    finalRank: integer("final_rank"),
    moved: text("moved"),
  },
  (t) => [uniqueIndex("league_member_period_user").on(t.period, t.userId), index("league_member_group").on(t.groupId)],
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

/**
 * What players think of a game: 1 to 5 stars from the results screen. One row per player and game;
 * rating again replaces it. Read by the admin page.
 */
export const gameRating = pgTable(
  "game_rating",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    gameId: text("game_id").notNull(),
    stars: integer("stars").notNull(),
    /** Finished runs of the game on the player's device when they rated it. */
    plays: integer("plays").notNull().default(0),
    /** For 1 or 2 stars: the "What was wrong?" picks (ids from src/platform/ratings.ts REASONS). */
    reasons: jsonb("reasons").$type<string[]>().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.gameId] }), index("game_rating_game").on(t.gameId)],
);

/**
 * Browsers that asked for the daily reminder (Web Push). One row per browser: the address its push
 * service gave us, the keys messages are encrypted with, and when the next reminder is due.
 */
export const pushReminder = pgTable(
  "push_reminder",
  {
    endpoint: text("endpoint").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    /** IANA time zone, e.g. "Europe/Stockholm", so the hour stays right when clocks change. */
    timeZone: text("time_zone").notNull(),
    /** Local hour the player wants it, 0 to 23. */
    hour: integer("hour").notNull(),
    nextAt: timestamp("next_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("push_reminder_next").on(t.nextAt), index("push_reminder_user").on(t.userId)],
);

/**
 * Visitor counting for /admin/visitors: one row per page opened, game started or game finished.
 * Never linked to a player. `visitor` is a hash of address + browser with a random salt that is thrown
 * away after the day, so it can't be traced back or followed from one day to the next (server/visits.ts).
 */
export const visitEvent = pgTable(
  "visit_event",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
    visitor: text("visitor").notNull(),
    /** "phone", "tablet" or "computer". */
    device: text("device").notNull(),
    /** "view", "start" (pressed Play) or "finish". */
    kind: text("kind").notNull(),
    /** First part of the path: "home", "daily", "explore", "play"... */
    page: text("page").notNull(),
    gameId: text("game_id"),
    /** Where the visit came from, on its first page only: "TikTok", "google.com"... */
    source: text("source"),
  },
  (t) => [index("visit_event_at").on(t.at), index("visit_event_visitor").on(t.visitor, t.at)],
);

/** Today's salt for the hash above. Yesterday's is deleted when a new day starts. */
export const visitSalt = pgTable("visit_salt", {
  day: text("day").primaryKey(),
  salt: text("salt").notNull(),
});
