import { TIERS, type LeagueState, type Row } from "./league";

/** "You moved up to Topaz!": what happened when last week (or month) ended, if you moved. */
export interface MoveNews {
  /** Stable per period, so the notice shows once per period and device. */
  key: string;
  moved: "up" | "down";
  from: string;
  to: string;
  toTier: number;
  rank: number | null;
}

/** The notice for this period, or null when you stayed, didn't play or it's your first week. */
export function moveNews(league: LeagueState, periodKey: string): MoveNews | null {
  const last = league.history[league.history.length - 1];
  if (!last || (last.moved !== "up" && last.moved !== "down")) return null;
  const to = last.moved === "up" ? Math.min(TIERS.length - 1, last.tier + 1) : Math.max(0, last.tier - 1);
  if (to === last.tier) return null;
  return { key: `${periodKey}:${last.moved}:${to}`, moved: last.moved, from: TIERS[last.tier]!, to: TIERS[to]!, toTier: to, rank: last.rank };
}

/** Your rival of the week: the closest player you can catch (or who can catch you). */
export interface Rival {
  row: Row;
  /** true: they're ahead of you, false: right behind you. */
  ahead: boolean;
  /** Points between you (always >= 0). */
  gap: number;
}

const isReal = (r: Row) => r.member.kind === "player" || r.member.kind === "friend";

/**
 * Picks one name to chase. Real players within three places win over practice rivals; otherwise
 * the player just above you, or just below if you're first. Nothing until you've played this period.
 */
export function rivalOfWeek(league: LeagueState): Rival | null {
  const you = league.you;
  if (you.daysPlayed === 0) return null;
  const others = league.rows.filter((r) => r.member.kind !== "you" && r.daysPlayed > 0);
  if (!others.length) return null;
  const dist = (r: Row) => Math.abs(r.rank - you.rank);
  // Ahead of you first (rank smaller), then by distance.
  const order = (a: Row, b: Row) => dist(a) - dist(b) || a.rank - b.rank;
  const real = others.filter((r) => isReal(r) && dist(r) <= 3).sort(order);
  const above = others.filter((r) => r.rank < you.rank).sort((a, b) => b.rank - a.rank);
  const below = others.filter((r) => r.rank > you.rank).sort((a, b) => a.rank - b.rank);
  const row = real[0] ?? above[0] ?? below[0]!;
  const ahead = row.rank < you.rank;
  return { row, ahead, gap: Math.abs(row.total - you.total) };
}
