import { GROUP_SIZE, groupReference, type Member, MOVE_ZONE, periodTable, rivalsFor, type Row, TIERS } from "./league";
import type { Period } from "./league-period";

/**
 * Real league groups (stage 4), shared by the server (to settle promotions) and the browser (to
 * draw the table). Up to 25 real players; practice rivals fill the empty places. The rivals come only
 * from the group's own data (seeded by the group id, scores from the real players' medians), so every
 * member sees the same table and the server settles with exactly the table players saw.
 */

export interface GroupScore {
  key: string;
  gameId: string;
  puzzle: number;
  score: number;
}
export interface GroupMember {
  key: string;
  name: string;
  you?: true;
}

/** The table of a group: real members plus rivals, over the period's days. Shared with the browser. */
export function groupTable(groupId: string, tier: number, members: readonly GroupMember[], scores: readonly GroupScore[], period: Period, today: number, dayFraction: number): Row[] {
  const byKey = new Map<string, Map<string, number>>();
  for (const s of scores) (byKey.get(s.key) ?? byKey.set(s.key, new Map()).get(s.key)!).set(`${s.puzzle}:${s.gameId}`, s.score);
  const real: Member[] = members.map((m) => ({
    id: m.key,
    name: m.name,
    kind: m.you ? "you" : "player",
    score: (p, g) => byKey.get(m.key)?.get(`${p}:${g}`) ?? null,
  }));
  const ref = groupReference(scores);
  const rivals = rivalsFor(0, tier, ref, today, dayFraction, { seed: `group:${groupId}`, count: Math.max(0, GROUP_SIZE - real.length) });
  return periodTable([...real, ...rivals], period.puzzles, today, period.bestDays);
}

export type Moved = "up" | "down" | "stay" | "idle";

export function movement(row: Pick<Row, "rank" | "daysPlayed">, tier: number): Moved {
  if (row.daysPlayed === 0) return "idle";
  if (row.rank <= MOVE_ZONE && tier < TIERS.length - 1) return "up";
  if (row.rank > GROUP_SIZE - MOVE_ZONE && tier > 0) return "down";
  return "stay";
}

