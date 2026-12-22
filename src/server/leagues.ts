import { and, desc, eq, ne, sql } from "drizzle-orm";
import { GROUP_SIZE, TIERS } from "@/platform/league";
import { type GroupMember, type GroupScore, groupTable, type Moved, movement } from "@/platform/league-group";
import { type Period, periodFor } from "@/platform/league-period";
export type { GroupMember, GroupScore, Moved };
import { gamesForPuzzle, isInSet } from "@/platform/schedule";
import { dayBests } from "./bests";
import { loadPicks } from "./daily-picks";
import type { Db } from "./db/client";
import { leagueGroup, leagueMember, profile } from "./db/schema";
import { guestName } from "./leaderboard";
import { livePuzzles } from "./rules";

/**
 * Real leagues (stage 4). Groups hold up to 25 real players; practice rivals fill the rest so a
 * group always looks and plays like 25. The rivals are built only from the group's own data (seeded
 * by the group id, scores from the real players' medians), so every member sees the same table, and
 * the server can settle promotions with exactly the table players saw.
 */

const keyOf = (groupId: string, userId: string) => {
  let h = 2166136261;
  const s = `${groupId}:${userId}`;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return `p${(h >>> 0).toString(36)}`;
};

/** Everything needed to draw (or settle) one group. */
async function loadGroup(db: Db, groupId: string, period: Period, viewer: string | null) {
  const rows = await db
    .select({ userId: leagueMember.userId, name: profile.name })
    .from(leagueMember)
    .leftJoin(profile, eq(profile.userId, leagueMember.userId))
    .where(eq(leagueMember.groupId, groupId))
    .orderBy(leagueMember.joinedAt);
  const ids = rows.map((r) => r.userId);
  const keys = new Map(ids.map((id) => [id, keyOf(groupId, id)]));
  const played = await dayBests(db, { puzzles: period.puzzles.filter((p) => p >= 1), userIds: ids });
  const members: GroupMember[] = rows.map((r) => ({ key: keys.get(r.userId)!, name: r.name || guestName(r.userId), ...(r.userId === viewer ? { you: true as const } : {}) }));
  const scores: GroupScore[] = played.flatMap((p) =>
    gamesForPuzzle(p.puzzle).includes(p.gameId) ? [{ key: keys.get(p.userId)!, gameId: p.gameId, puzzle: p.puzzle, score: p.score }] : [],
  );
  return { members, scores, keys };
}

/** Settles a finished group: final place and movement for each real member (stored once). */
async function settle(db: Db, groupId: string, tier: number, period: Period) {
  const { members, scores, keys } = await loadGroup(db, groupId, period, null);
  const last = period.puzzles[period.puzzles.length - 1]!;
  const table = groupTable(groupId, tier, members, scores, period, last, 1);
  for (const [userId, key] of keys) {
    const row = table.find((r) => r.member.id === key);
    if (!row) continue;
    await db
      .update(leagueMember)
      .set({ finalRank: row.rank, moved: movement(row, tier) })
      .where(and(eq(leagueMember.groupId, groupId), eq(leagueMember.userId, userId)));
  }
}

/** A period is over once it is past everywhere on Earth. */
const isOver = (period: Period, now: Date) => period.puzzles[period.puzzles.length - 1]! < Math.min(...livePuzzles(now));

/** Your tier for a new period: your last group's result moves you, idle periods don't. */
export async function tierFor(db: Db, userId: string, period: Period, now = new Date()): Promise<{ tier: number; last: LastResult | null }> {
  const [prev] = await db
    .select()
    .from(leagueMember)
    .where(and(eq(leagueMember.userId, userId), ne(leagueMember.period, period.id)))
    .orderBy(desc(leagueMember.joinedAt))
    .limit(1);
  if (!prev) return { tier: 0, last: null };
  const prevPeriod = periodOf(prev.period);
  let moved = prev.moved as Moved | null;
  let rank = prev.finalRank;
  if (!moved && prevPeriod && isOver(prevPeriod, now)) {
    await settle(db, prev.groupId, prev.tier, prevPeriod);
    const [again] = await db.select().from(leagueMember).where(and(eq(leagueMember.groupId, prev.groupId), eq(leagueMember.userId, userId)));
    moved = (again?.moved as Moved | null) ?? null;
    rank = again?.finalRank ?? null;
  }
  const delta = moved === "up" ? 1 : moved === "down" ? -1 : 0;
  return {
    tier: Math.max(0, Math.min(TIERS.length - 1, prev.tier + delta)),
    last: { id: prev.period, period: prevPeriod?.label ?? prev.period, tier: prev.tier, rank, moved: moved ?? "stay" },
  };
}

export interface LastResult {
  /** Period id ("w2941"). */
  id: string;
  period: string;
  tier: number;
  rank: number | null;
  moved: Moved;
}

/** "w2941" / "m2026-12" back to a Period. */
export function periodOf(id: string): Period | null {
  const w = /^w(\d+)$/.exec(id);
  if (w) {
    // weekOf(puzzle) = floor((dayNumber(launch) + puzzle - 1 + 3) / 7); the Monday of week n is any puzzle in it.
    const probe = periodFor(1, "week");
    const base = Number(probe.id.slice(1));
    return periodFor(probe.puzzles[0]! + (Number(w[1]) - base) * 7, "week");
  }
  const m = /^m(\d{4})-(\d{2})$/.exec(id);
  if (m) {
    const first = periodFor(1, "month");
    const [fy, fm] = first.id.slice(1).split("-").map(Number) as [number, number];
    const months = (Number(m[1]) - fy) * 12 + (Number(m[2]) - fm);
    let p = first.puzzles[0]!;
    let cur = first;
    for (let i = 0; i < months; i++) {
      p = cur.puzzles[cur.puzzles.length - 1]! + 1;
      cur = periodFor(p, "month");
    }
    for (let i = 0; i > months; i--) {
      p = cur.puzzles[0]! - 1;
      cur = periodFor(p, "month");
    }
    return cur;
  }
  return null;
}

/**
 * Puts a player in a group for the period of `puzzle`, if they aren't in one yet: the oldest group
 * of their tier with a free place, or a new one. Called when a daily is counted.
 */
export async function ensureMember(db: Db, userId: string, puzzle: number, now = new Date()): Promise<string> {
  const period = periodFor(puzzle);
  const [mine] = await db.select().from(leagueMember).where(and(eq(leagueMember.period, period.id), eq(leagueMember.userId, userId)));
  if (mine) return mine.groupId;
  const { tier } = await tierFor(db, userId, period, now);
  return db.transaction(async (tx) => {
    // One joiner at a time per period and tier, so two players can't both take the 25th place.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`league:${period.id}:${tier}`}))`);
    const [again] = await tx.select().from(leagueMember).where(and(eq(leagueMember.period, period.id), eq(leagueMember.userId, userId)));
    if (again) return again.groupId;
    const open = await tx.execute(sql`
      select g.id from league_group g
      where g.period = ${period.id} and g.tier = ${tier}
        and (select count(*) from league_member m where m.group_id = g.id) < ${GROUP_SIZE}
      order by g.created_at, g.id limit 1`);
    let groupId = (open.rows[0] as { id: string } | undefined)?.id;
    if (!groupId) {
      groupId = crypto.randomUUID();
      await tx.insert(leagueGroup).values({ id: groupId, period: period.id, tier });
    }
    await tx.insert(leagueMember).values({ period: period.id, userId, groupId, tier });
    return groupId;
  });
}

/** After a run is counted: places the player in the period's group if it was one of the day's games. */
export async function joinLeagueAfter(db: Db, run: { userId: string; gameId: string; puzzle: number | null; variant: string; status: string }) {
  if (run.status !== "counted" || run.puzzle === null || run.variant !== "") return;
  await loadPicks(db);
  if (!isInSet(run.puzzle, run.gameId)) return;
  const mine = await dayBests(db, { puzzles: [run.puzzle], userIds: [run.userId] });
  if (mine.some((m) => m.gameId === run.gameId)) await ensureMember(db, run.userId, run.puzzle);
}

export interface LeagueResponse {
  period: { kind: Period["kind"]; id: string; label: string; bestDays: number; puzzles: number[] };
  tier: number;
  placed: boolean;
  group: { id: string; members: GroupMember[]; scores: GroupScore[] } | null;
  last: LastResult | null;
}

/** The player's league this period. Joins it if they already have a counted daily in the period. */
export async function leagueFor(db: Db, userId: string, puzzle: number, now = new Date()): Promise<LeagueResponse> {
  const period = periodFor(puzzle);
  const info = { kind: period.kind, id: period.id, label: period.label, bestDays: period.bestDays, puzzles: period.puzzles };
  let [mine] = await db.select().from(leagueMember).where(and(eq(leagueMember.period, period.id), eq(leagueMember.userId, userId)));
  if (!mine) {
    const [counted] = await dayBests(db, { puzzles: period.puzzles.filter((p) => p >= 1), userIds: [userId] });
    if (counted?.puzzle) {
      await ensureMember(db, userId, counted.puzzle, now);
      [mine] = await db.select().from(leagueMember).where(and(eq(leagueMember.period, period.id), eq(leagueMember.userId, userId)));
    }
  }
  const { tier, last } = mine ? { tier: mine.tier, last: (await tierFor(db, userId, period, now)).last } : await tierFor(db, userId, period, now);
  if (!mine) return { period: info, tier, placed: false, group: null, last };
  const { members, scores } = await loadGroup(db, mine.groupId, period, userId);
  return { period: info, tier, placed: true, group: { id: mine.groupId, members, scores }, last };
}

/** Admin: how full the leagues are this period. */
export async function leagueOverview(db: Db, now = new Date()) {
  const period = periodFor(Math.max(...livePuzzles(now)));
  const r = await db.execute(sql`
    select g.tier, count(distinct g.id)::int as groups, count(m.user_id)::int as players
    from league_group g left join league_member m on m.group_id = g.id
    where g.period = ${period.id}
    group by g.tier order by g.tier desc`);
  const tiers = (r.rows as { tier: number; groups: number; players: number }[]).map((t) => ({ ...t, name: TIERS[t.tier] ?? `Tier ${t.tier + 1}` }));
  return { period, tiers, groups: tiers.reduce((a, t) => a + t.groups, 0), players: tiers.reduce((a, t) => a + t.players, 0) };
}
