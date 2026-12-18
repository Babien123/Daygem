import { gameById } from "@/games/registry";
import { categoryById } from "./categories";
import { GROUP_SIZE, type LeagueState, MOVE_ZONE, TIERS } from "./league";
import { gamesForPuzzle } from "./schedule";
import { streakInfo } from "./streak";
import { dateKeyForPuzzle, nextThemeDay, puzzlesOfWeek, weekdayOf, weekOf as weekOfPuzzle } from "./theme";
import type { CategoryId, GameResult } from "./types";

/**
 * The weekly report: a look back at one Monday-to-Sunday week of Daily play.
 * It comes out on Sundays (for the week ending that day) and stays readable afterwards.
 */

export interface WeekReport {
  week: number[];
  first: number;
  last: number;
  daysPlayed: number;
  gamesPlayed: number;
  total: number;
  bestDay: { puzzle: number; total: number } | null;
  bestRun: { gameId: string; title: string; score: number; puzzle: number } | null;
  personalBests: number;
  /** Average round quality per category this week, 0..100, best first. */
  categories: { id: CategoryId; label: string; value: number; runs: number }[];
  streak: number;
  /** Your league week: live this week, final for earlier weeks. */
  league: { tier: string; rank: number; outlook: "up" | "down" | "stay"; final: boolean } | null;
  nextTheme: { puzzle: number; label: string } | null;
  headline: string;
}

/** The week the report should show today: this week on Sunday, otherwise last week. */
export function reportWeekFor(today: number): number {
  return weekdayOf(today) === 0 ? today : puzzlesOfWeek(today)[0]! - 1;
}

export function weekReport(results: readonly GameResult[], anyPuzzle: number, today: number, league: LeagueState | null): WeekReport {
  const week = puzzlesOfWeek(anyPuzzle).filter((p) => p >= 1 && p <= today);
  const inWeek = new Set(week);
  const daily = results.filter((r) => r.mode === "daily" && r.puzzle && inWeek.has(r.puzzle));
  const byDay = new Map<number, number>();
  for (const r of daily) byDay.set(r.puzzle!, (byDay.get(r.puzzle!) ?? 0) + r.score);
  const bestDayEntry = [...byDay.entries()].sort((a, b) => b[1] - a[1])[0];
  const bestRunR = [...daily].sort((a, b) => b.score - a.score)[0];

  // Personal bests set this week (in any mode except duels).
  const sorted = [...results].filter((r) => r.mode !== "ghost").sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
  const best = new Map<string, number>();
  const first = dateKeyForPuzzle(week[0] ?? anyPuzzle);
  const last = dateKeyForPuzzle(week[week.length - 1] ?? anyPuzzle);
  let pbs = 0;
  for (const r of sorted) {
    const day = r.mode === "daily" && r.puzzle ? dateKeyForPuzzle(r.puzzle) : r.finishedAt.slice(0, 10);
    const prev = best.get(r.gameId);
    if (prev !== undefined && r.score > prev && day >= first && day <= last) pbs++;
    best.set(r.gameId, Math.max(prev ?? -1, r.score));
  }

  const cats = new Map<CategoryId, { q: number; n: number }>();
  for (const r of results) {
    const day = r.mode === "daily" && r.puzzle ? dateKeyForPuzzle(r.puzzle) : r.finishedAt.slice(0, 10);
    if (day < first || day > last || !r.rounds.length) continue;
    const c = gameById(r.gameId)?.category;
    if (!c) continue;
    const cur = cats.get(c) ?? { q: 0, n: 0 };
    cur.q += r.rounds.reduce((a, k) => a + k.quality, 0) / r.rounds.length;
    cur.n++;
    cats.set(c, cur);
  }
  const categories = [...cats.entries()]
    .map(([id, v]) => ({ id, label: categoryById(id).label, value: Math.round((100 * v.q) / v.n), runs: v.n }))
    .sort((a, b) => b.value - a.value);

  const lastP = week[week.length - 1] ?? today;
  const st = streakInfo(results, Math.min(today, lastP));
  let lg: WeekReport["league"] = null;
  if (league) {
    const wk = week.length ? weekOfPuzzle(week[0]!) : null;
    if (wk === league.week && league.you.daysPlayed) {
      lg = { tier: TIERS[league.tier]!, rank: league.you.rank, outlook: league.you.rank <= MOVE_ZONE ? "up" : league.you.rank > GROUP_SIZE - MOVE_ZONE ? "down" : "stay", final: false };
    } else {
      const h = league.history.find((x) => x.week === wk);
      if (h && h.rank !== null) lg = { tier: TIERS[h.tier]!, rank: h.rank, outlook: h.moved === "idle" ? "stay" : h.moved, final: true };
    }
  }
  const nt = nextThemeDay(lastP + 1);
  const daysPlayed = byDay.size;
  const headline =
    daysPlayed === 0
      ? "A quiet week. A new one starts Monday."
      : daysPlayed === week.length && week.length === 7
        ? "Every single day. A perfect week."
        : categories[0]
          ? `${daysPlayed} ${daysPlayed === 1 ? "day" : "days"} played, sharpest at ${categories[0].label}.`
          : `${daysPlayed} ${daysPlayed === 1 ? "day" : "days"} played.`;

  return {
    week,
    first: week[0] ?? anyPuzzle,
    last: lastP,
    daysPlayed,
    gamesPlayed: daily.length,
    total: daily.reduce((a, r) => a + r.score, 0),
    bestDay: bestDayEntry ? { puzzle: bestDayEntry[0], total: bestDayEntry[1] } : null,
    bestRun: bestRunR ? { gameId: bestRunR.gameId, title: gameById(bestRunR.gameId)?.title ?? bestRunR.gameId, score: bestRunR.score, puzzle: bestRunR.puzzle! } : null,
    personalBests: pbs,
    categories,
    streak: st.current,
    league: lg,
    nextTheme: nt ? { puzzle: nt.puzzle, label: categoryById(nt.category).label } : null,
    headline,
  };
}

/** Past Daily Sets, newest first, for the archive. */
export function archiveDays(today: number): { puzzle: number; games: string[] }[] {
  const out: { puzzle: number; games: string[] }[] = [];
  for (let p = today - 1; p >= 1; p--) out.push({ puzzle: p, games: gamesForPuzzle(p) });
  return out;
}
