/**
 * Pure ranking maths for the real leaderboards (stage 2). No database here, so it is easy to test.
 *
 * - One game (today, this week, this month or all time): each player's best raw score, ties share a rank (1, 2, 2, 4).
 * - Daily Set: raw scores aren't comparable between games, so each game gives placement points
 *   instead: 1000 * (players you beat) / (players - 1). Beat everyone = 1000, last = 0, alone = 1000,
 *   a tie counts as half a win.
 *   A player's day total is the sum over the games they played (max 1000 per game).
 * - Week: the best five day totals from Monday to today.
 */

export interface Entry {
  userId: string;
  score: number;
}
export interface Ranked extends Entry {
  rank: number;
}

export const WEEK_BEST_DAYS = 5;

/** Highest first; ties share the rank. Ties keep input order (pass earliest finish first). */
export function rank<T extends Entry>(entries: readonly T[]): (T & { rank: number })[] {
  const sorted = [...entries].sort((a, b) => b.score - a.score);
  let last = Number.NaN;
  let lastRank = 0;
  return sorted.map((e, i) => {
    if (e.score !== last) {
      lastRank = i + 1;
      last = e.score;
    }
    return { ...e, rank: lastRank };
  });
}

export function placementPoints(beaten: number, players: number): number {
  if (players <= 1) return 1000;
  return Math.round((1000 * beaten) / (players - 1));
}

/**
 * Placement points for each player in one game. A tie counts as half a win against each player you
 * tied with, so two players sharing first place both get a fair share instead of nothing.
 */
export function gamePoints(entries: readonly Entry[]): Map<string, number> {
  const scores = entries.map((e) => e.score).sort((a, b) => a - b);
  const firstAtLeast = (s: number, strict: boolean) => {
    let lo = 0;
    let hi = scores.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (strict ? scores[mid]! <= s : scores[mid]! < s) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };
  return new Map(
    entries.map((e) => {
      const below = firstAtLeast(e.score, false);
      const tied = firstAtLeast(e.score, true) - below - 1;
      return [e.userId, placementPoints(below + tied / 2, entries.length)];
    }),
  );
}

export interface GameRow extends Entry {
  gameId: string;
}

/** A Daily Set's totals: sum of placement points per player, plus how many set games they played. */
export function dayTotals(rows: readonly GameRow[]): { userId: string; score: number; games: number }[] {
  const byGame = new Map<string, Entry[]>();
  for (const r of rows) (byGame.get(r.gameId) ?? byGame.set(r.gameId, []).get(r.gameId)!).push(r);
  const totals = new Map<string, { score: number; games: number }>();
  for (const entries of byGame.values()) {
    for (const [userId, pts] of gamePoints(entries)) {
      const t = totals.get(userId) ?? { score: 0, games: 0 };
      t.score += pts;
      t.games += 1;
      totals.set(userId, t);
    }
  }
  return [...totals].map(([userId, t]) => ({ userId, ...t }));
}

/** The week's totals: best five day totals per player, and how many days they played. */
export function weekTotals(days: readonly { userId: string; score: number }[][]): { userId: string; score: number; games: number }[] {
  const per = new Map<string, number[]>();
  for (const day of days) for (const d of day) (per.get(d.userId) ?? per.set(d.userId, []).get(d.userId)!).push(d.score);
  return [...per].map(([userId, s]) => ({
    userId,
    score: s.sort((a, b) => b - a).slice(0, WEEK_BEST_DAYS).reduce((a, b) => a + b, 0),
    games: s.length,
  }));
}

/** What the page shows: the top rows, and your own row with neighbours when you're further down. */
export function pageOf<T extends Ranked>(ranked: readonly T[], me: string | null, top = 10, around = 2): { top: T[]; around: T[]; me: T | null } {
  const i = me ? ranked.findIndex((r) => r.userId === me) : -1;
  const mine = i >= 0 ? ranked[i]! : null;
  const head = ranked.slice(0, top);
  const near = i >= top ? ranked.slice(Math.max(top, i - around), i + around + 1) : [];
  return { top: head, around: near, me: mine };
}

/** Your row with up to `around` rows on each side, best first. Empty when you're not on the board. */
export function neighbours<T extends Ranked>(ranked: readonly T[], me: string | null, around = 5): T[] {
  const i = me ? ranked.findIndex((r) => r.userId === me) : -1;
  return i < 0 ? [] : ranked.slice(Math.max(0, i - around), i + around + 1);
}

/** The middle score (mean of the two middle ones for an even count). Null for no scores. */
export function median(scores: readonly number[]): number | null {
  if (!scores.length) return null;
  const s = [...scores].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid]! : Math.round((s[mid - 1]! + s[mid]!) / 2);
}

/** The next "round" number at or above x: 1, 2, 2.5, 5 or 10 times a power of ten. */
export function niceCeil(x: number): number {
  if (x <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(x)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * pow >= x) return m * pow;
  return 10 * pow;
}

export interface Histogram {
  lo: number;
  hi: number;
  counts: number[];
}

/**
 * A coarse picture of everyone's scores: `buckets` equal steps from 0 (or the lowest score, if
 * below zero) up to a round number above the best. Counts only, so it says nothing about any one player.
 */
export function histogram(scores: readonly number[], buckets = 30): Histogram | null {
  if (!scores.length) return null;
  const lo = Math.min(0, ...scores);
  const hi = lo + niceCeil(Math.max(...scores) - lo);
  const counts = Array.from({ length: buckets }, () => 0);
  for (const s of scores) counts[Math.min(buckets - 1, Math.max(0, Math.floor(((s - lo) / (hi - lo)) * buckets)))]!++;
  return { lo, hi, counts };
}
