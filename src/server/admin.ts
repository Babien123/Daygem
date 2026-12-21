import { timingSafeEqual } from "node:crypto";
import { desc, sql } from "drizzle-orm";
import type { Db } from "./db/client";
import { attempt } from "./db/schema";

/** The admin page is open to whoever has ADMIN_TOKEN (set in Vercel). Without it, there is no admin page. */
export const ADMIN_COOKIE = "daygem_admin";

export function adminToken(): string | null {
  const t = process.env.ADMIN_TOKEN;
  return t && t.length >= 12 ? t : null;
}

export function isAdminToken(given: string | undefined | null): boolean {
  const t = adminToken();
  if (!t || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(t);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Days are Stockholm days. */
const DAY = sql.raw(`(started_at at time zone 'Europe/Stockholm')::date`);
const TODAY = sql.raw(`(now() at time zone 'Europe/Stockholm')::date`);

export interface DayRow {
  day: string;
  active: number;
  newPlayers: number;
  plays: number;
  dailies: number;
  fullSets: number;
}
export interface GameRow {
  gameId: string;
  plays: number;
  players: number;
  practice: number;
  dailyStarted: number;
  dailyFinished: number;
  medianScore: number | null;
  avgSeconds: number | null;
  repeatPlayers: number;
}
export interface Kpis {
  players: number;
  activeToday: number;
  newToday: number;
  playsToday: number;
  active7: number;
  returning: number;
  eligibleForReturn: number;
  flagged: number;
}
export interface AdminData {
  kpis: Kpis;
  days: DayRow[];
  games: GameRow[];
  hours: { hour: number; plays: number }[];
  latest: (typeof attempt.$inferSelect)[];
}

/** Free play that was started and left isn't a play. */
const PLAYS = sql.raw(`(select * from attempt where not (mode = 'practice' and status = 'started')) as attempt`);

const rows = async <T>(db: Db, q: ReturnType<typeof sql>): Promise<T[]> => (await db.execute(q)).rows as T[];

export async function adminData(db: Db): Promise<AdminData> {
  const [k] = await rows<Kpis>(
    db,
    sql`with firsts as (select user_id, min(${DAY}) as first_day from ${PLAYS} group by user_id),
            days as (select user_id, count(distinct ${DAY}) as n from ${PLAYS} group by user_id)
        select
          (select count(*) from firsts)::int as "players",
          (select count(distinct user_id) from ${PLAYS} where ${DAY} = ${TODAY})::int as "activeToday",
          (select count(*) from firsts where first_day = ${TODAY})::int as "newToday",
          (select count(*) from ${PLAYS} where ${DAY} = ${TODAY} and status <> 'imported')::int as "playsToday",
          (select count(distinct user_id) from ${PLAYS} where ${DAY} > ${TODAY} - 7)::int as "active7",
          (select count(*) from days d join firsts f using (user_id) where f.first_day < ${TODAY} and d.n >= 2)::int as "returning",
          (select count(*) from firsts where first_day < ${TODAY})::int as "eligibleForReturn",
          (select count(*) from ${PLAYS} where status = 'flagged')::int as "flagged"`,
  );

  const days = await rows<DayRow>(
    db,
    sql`with span as (select generate_series(${TODAY} - 13, ${TODAY}, interval '1 day')::date as day),
            firsts as (select user_id, min(${DAY}) as first_day from ${PLAYS} group by user_id),
            sets as (select ${DAY} as day, user_id from ${PLAYS} where mode = 'daily' and status in ('counted','flagged') group by 1, 2, puzzle having count(*) >= 3)
        select to_char(s.day, 'YYYY-MM-DD') as "day",
          (select count(distinct user_id) from ${PLAYS} where ${DAY} = s.day)::int as "active",
          (select count(*) from firsts where first_day = s.day)::int as "newPlayers",
          (select count(*) from ${PLAYS} where ${DAY} = s.day and status <> 'imported')::int as "plays",
          (select count(*) from ${PLAYS} where ${DAY} = s.day and mode = 'daily' and status in ('counted','flagged'))::int as "dailies",
          (select count(*) from sets where sets.day = s.day)::int as "fullSets"
        from span s order by s.day desc`,
  );

  const games = await rows<GameRow>(
    db,
    sql`with recent as (select * from ${PLAYS} where ${DAY} > ${TODAY} - 7 and status <> 'imported'),
            per_user as (select game_id, user_id, count(*) as n from recent group by 1, 2)
        select r.game_id as "gameId",
          count(*) filter (where r.status <> 'started')::int as "plays",
          count(distinct r.user_id)::int as "players",
          count(*) filter (where r.mode <> 'daily')::int as "practice",
          count(*) filter (where r.mode = 'daily')::int as "dailyStarted",
          count(*) filter (where r.mode = 'daily' and r.status in ('counted','flagged'))::int as "dailyFinished",
          (percentile_cont(0.5) within group (order by r.score) filter (where r.score is not null))::int as "medianScore",
          round(avg(r.duration_ms) / 1000.0)::int as "avgSeconds",
          (select count(*) from per_user p where p.game_id = r.game_id and p.n >= 2)::int as "repeatPlayers"
        from recent r group by r.game_id order by 2 desc, 3 desc`,
  );

  const hours = await rows<{ hour: number; plays: number }>(
    db,
    sql`select extract(hour from started_at at time zone 'Europe/Stockholm')::int as "hour", count(*)::int as "plays"
        from ${PLAYS} where ${DAY} > ${TODAY} - 7 and status <> 'imported' group by 1 order by 1`,
  );

  const latest = await db.select().from(attempt).orderBy(desc(attempt.startedAt)).limit(50);
  return { kpis: k!, days, games, hours, latest };
}
