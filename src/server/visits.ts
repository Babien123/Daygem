import { createHash, randomBytes } from "node:crypto";
import { sql } from "drizzle-orm";
import { gameById } from "@/games/registry";
import type { Db } from "./db/client";
import { visitEvent, visitSalt } from "./db/schema";
import type { Failure } from "./attempts";

/*
 * Visitor counting: phones and computers, games opened, and where visits end.
 *
 * Without cookies: a visitor is hash(address + browser + today's random salt). The address is never
 * saved and the salt is deleted the next day, so a visitor can't be recognised across days. That also
 * means the same person on two days counts as two visitors, and two people with the same phone model
 * behind the same address can count as one.
 */

export const DEVICES = ["phone", "computer", "tablet"] as const;
export type Device = (typeof DEVICES)[number];

/** Events one visitor can add per day; far above real use, so a script can't fill the database. */
const MAX_PER_DAY = 1000;
const KEEP_DAYS = 365;

const BOT = /bot\b|bot\/|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|whatsapp\/|vercel|curl|wget|python|axios|node-fetch|go-http|monitor|uptime/i;
export const isBot = (ua: string): boolean => !ua || BOT.test(ua);

/** From the browser's own description. iPads present themselves as Macs, so they mostly count as computers. */
export function deviceOf(ua: string): Device {
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return "tablet";
  return /Mobi|iPhone|iPod|Android/i.test(ua) ? "phone" : "computer";
}

const APPS: [string, RegExp][] = [
  ["TikTok", /musical_ly|bytedance|tiktok|trill_/i],
  ["Instagram", /Instagram/i],
  ["Facebook", /FBAN|FBAV|FB_IAB/i],
  ["Snapchat", /Snapchat/i],
];
const SITES: [string, RegExp][] = [
  ["TikTok", /(^|\.)tiktok\.com$|^tiktok$/i],
  ["YouTube", /(^|\.)youtube\.com$|(^|\.)youtu\.be$|^youtube$|android\.youtube$/i],
  ["Instagram", /(^|\.)instagram\.com$|^instagram$/i],
  ["Facebook", /(^|\.)facebook\.com$|^facebook$/i],
  ["Google", /(^|\.)google\.[a-z.]+$|^google$/i],
  ["Bing", /(^|\.)bing\.com$/i],
  ["Reddit", /(^|\.)reddit\.com$|^reddit$/i],
];

/** Where a visit came from: ?utm_source, then the app whose built-in browser this is, then the linking site. */
export function sourceOf(ua: string, from: unknown, campaign: unknown): string | null {
  const tidy = (v: unknown) => (typeof v === "string" && /^[\w.-]{1,60}$/.test(v) ? v.toLowerCase().replace(/^www\./, "") : null);
  const named = (v: string) => SITES.find(([, re]) => re.test(v))?.[0] ?? v;
  const c = tidy(campaign);
  if (c) return named(c);
  const app = APPS.find(([, re]) => re.test(ua));
  if (app) return app[0];
  const f = tidy(from);
  return f ? named(f) : null;
}

/** "/" is "home", "/play/hue" is "play" + the game; anything else is its first part, so new pages just show up. */
export function pageOf(path: unknown): { page: string; gameId: string | null } | null {
  if (typeof path !== "string" || !path.startsWith("/") || path.length > 200) return null;
  const [first = "", second = ""] = path.slice(1).split("/");
  if (first === "") return { page: "home", gameId: null };
  if (!/^[a-z][a-z0-9-]{0,23}$/.test(first) || first === "admin" || first === "api") return null;
  if (first !== "play") return { page: first, gameId: null };
  return gameById(second) ? { page: "play", gameId: second } : null;
}

const stockholmDay = (d: Date) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" }).format(d);

let cached: { day: string; salt: string } | null = null;

/** Today's salt, the same on every server. The first visit of a day makes it and clears out what is too old. */
async function saltFor(db: Db, day: string): Promise<string> {
  if (cached?.day === day) return cached.salt;
  const made = await db.insert(visitSalt).values({ day, salt: randomBytes(32).toString("hex") }).onConflictDoNothing().returning();
  if (made.length) {
    await db.execute(sql`delete from visit_salt where day < ${day}`);
    await db.execute(sql`delete from visit_event where at < now() - make_interval(days => ${KEEP_DAYS})`);
  }
  const [row] = made.length ? made : await db.select().from(visitSalt).where(sql`${visitSalt.day} = ${day}`);
  // Another server has already moved on to the next day: use a salt nobody keeps.
  if (!row) return randomBytes(32).toString("hex");
  cached = { day, salt: row.salt };
  return row.salt;
}

export async function recordVisit(db: Db, who: { ip: string; ua: string }, body: Record<string, unknown>, now = new Date()): Promise<{ ok: true } | Failure> {
  const { kind } = body;
  if (kind !== "view" && kind !== "start" && kind !== "finish") return { error: "bad-kind", status: 400 };
  const at = pageOf(body.path);
  if (!at || (kind !== "view" && !at.gameId)) return { error: "bad-path", status: 400 };
  const salt = await saltFor(db, stockholmDay(now));
  const visitor = createHash("sha256").update(`${salt}|${who.ip}|${who.ua}`).digest("base64url").slice(0, 22);
  const [{ n } = { n: 0 }] = (await db.execute(sql`select count(*)::int as n from visit_event where visitor = ${visitor}`)).rows as { n: number }[];
  if (n >= MAX_PER_DAY) return { error: "too-many", status: 429 };
  await db.insert(visitEvent).values({
    at: now,
    visitor,
    device: deviceOf(who.ua),
    kind,
    ...at,
    source: kind === "view" ? sourceOf(who.ua, body.from, body.campaign) : null,
  });
  return { ok: true };
}

// ---------- the admin view ----------

export interface DeviceRow {
  device: Device;
  visitors: number;
  visits: number;
  /** Visits that opened at least one game, pressed Play, and played a game to the end. */
  opened: number;
  started: number;
  finished: number;
  /** Visits with one page and nothing else. */
  bounced: number;
}
export interface VisitDay {
  day: string;
  phone: number;
  computer: number;
  tablet: number;
}
export interface OpenedGame {
  gameId: string;
  opened: number;
  phone: number;
  computer: number;
  started: number;
  finished: number;
  /** Visits that ended in this game before it was finished. */
  left: number;
}
export interface ExitRow {
  place: string;
  phone: number;
  computer: number;
  tablet: number;
  total: number;
}
export interface SourceRow {
  source: string;
  visits: number;
  phone: number;
  started: number;
}
export interface VisitData {
  since: string | null;
  devices: DeviceRow[];
  days: VisitDay[];
  games: OpenedGame[];
  exits: ExitRow[];
  sources: SourceRow[];
}

const DAY = sql.raw(`(at at time zone 'Europe/Stockholm')::date`);
const TODAY = sql.raw(`(now() at time zone 'Europe/Stockholm')::date`);

/** Everything on /admin/visitors for the last `days` Stockholm days (1 = today). A 30 minute pause starts a new visit. */
export async function visitData(db: Db, days: number, chartDays = Math.max(14, days)): Promise<VisitData> {
  const rows = async <T>(q: ReturnType<typeof sql>) => (await db.execute(q)).rows as T[];
  const ev = sql`ev as (
      select *, visitor || ':' || sum(gap) over (partition by visitor order by at, id) as visit
      from (select *, case when at - lag(at) over (partition by visitor order by at, id) <= interval '30 minutes' then 0 else 1 end as gap
            from visit_event where at > now() - make_interval(days => ${days + 1}::int) and ${DAY} > ${TODAY} - ${days}::int) e)`;

  const [first] = await rows<{ since: string | null }>(sql`select to_char(min(${DAY}), 'YYYY-MM-DD') as "since" from visit_event`);
  const devices = await rows<DeviceRow>(sql`with ${ev},
      v as (select visit, min(visitor) as visitor, min(device) as device, count(*) as n,
              bool_or(page = 'play') as opened, bool_or(kind <> 'view') as started, bool_or(kind = 'finish') as finished
            from ev group by visit)
    select device as "device", count(distinct visitor)::int as "visitors", count(*)::int as "visits",
      count(*) filter (where opened)::int as "opened", count(*) filter (where started)::int as "started",
      count(*) filter (where finished)::int as "finished", count(*) filter (where n = 1)::int as "bounced"
    from v group by device`);
  const perDay = await rows<VisitDay>(sql`
    select to_char(s.day, 'YYYY-MM-DD') as "day",
      count(distinct visitor) filter (where device = 'phone')::int as "phone",
      count(distinct visitor) filter (where device = 'computer')::int as "computer",
      count(distinct visitor) filter (where device = 'tablet')::int as "tablet"
    from (select generate_series(${TODAY} - ${chartDays - 1}::int, ${TODAY}, interval '1 day')::date as day) s
      left join visit_event on ${DAY} = s.day and at > now() - make_interval(days => ${chartDays + 1}::int)
    group by s.day order by s.day`);
  // A visit that is still going on hasn't left yet, so only visits quiet for 30 minutes count as ended.
  const games = await rows<OpenedGame>(sql`with ${ev},
      last as (select distinct on (visit) visit, game_id, kind, at from ev order by visit, at desc, id desc),
      g as (select visit, game_id, min(device) as device, bool_or(kind <> 'view') as started, bool_or(kind = 'finish') as finished
            from ev where game_id is not null group by visit, game_id)
    select g.game_id as "gameId", count(*)::int as "opened",
      count(*) filter (where g.device = 'phone')::int as "phone", count(*) filter (where g.device = 'computer')::int as "computer",
      count(*) filter (where g.started)::int as "started", count(*) filter (where g.finished)::int as "finished",
      count(*) filter (where l.game_id = g.game_id and l.kind <> 'finish' and l.at < now() - interval '30 minutes')::int as "left"
    from g join last l using (visit) group by g.game_id order by 2 desc, 5 desc, 1`);
  const exits = await rows<ExitRow>(sql`with ${ev},
      last as (select distinct on (visit) * from ev order by visit, at desc, id desc)
    select case when kind = 'finish' then 'results' when kind = 'start' then 'mid-game' when page = 'play' then 'game-start' else page end as "place",
      count(*) filter (where device = 'phone')::int as "phone", count(*) filter (where device = 'computer')::int as "computer",
      count(*) filter (where device = 'tablet')::int as "tablet", count(*)::int as "total"
    from last where at < now() - interval '30 minutes' group by 1 order by 5 desc, 1 limit 12`);
  const sources = await rows<SourceRow>(sql`with ${ev},
      v as (select visit, min(device) as device, bool_or(kind <> 'view') as started, (array_agg(source order by at, id) filter (where source is not null))[1] as source
            from ev group by visit)
    select coalesce(source, 'direct') as "source", count(*)::int as "visits",
      count(*) filter (where device = 'phone')::int as "phone", count(*) filter (where started)::int as "started"
    from v group by 1 order by 2 desc, 1 limit 15`);
  return { since: first?.since ?? null, devices, days: perDay, games, exits, sources };
}
