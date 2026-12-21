import { FLAG_THEMES } from "@/games/flags/theme-list";
import { LIVE_GAMES } from "@/games/registry";
import { CATEGORIES } from "./categories";
import { GEMS, gemOfDay } from "./gem-list";
import { dateKeyOf } from "./daily";
import { type LeagueState, makeReference } from "./league";
import type { Player } from "./player";
import { gamesForPuzzle } from "./schedule";
import { type Season, seasonOfDate } from "./seasons";
import { streakInfo } from "./streak";
import { dateKeyForPuzzle, themeFor } from "./theme";
import type { GameResult } from "./types";

/**
 * Achievements are computed from results every time (nothing to fake, nothing to drift). None are
 * for sale and none change scores. Season achievements are new every month; the rest are permanent.
 */

export type Glyph = "flame" | "star" | "grid" | "ghost" | "crown" | "compass" | "bolt" | "shield" | "people" | "medal" | "sun" | "mountain" | "sparkle" | "flag";

export interface Achievement {
  id: string;
  title: string;
  description: string;
  glyph: Glyph;
  /** Season number for seasonal ones. */
  season?: number;
  goal: number;
  progress: number;
  done: boolean;
}

interface Ctx {
  results: readonly GameResult[];
  today: number;
  todayKey: string;
  player: Player;
  league: LeagueState | null;
}

const dayOf = (r: GameResult) => (r.mode === "daily" && r.puzzle ? dateKeyForPuzzle(r.puzzle) : dateKeyOf(new Date(r.finishedAt)));
const inSeason = (s: Season) => (r: GameResult) => {
  const d = dayOf(r);
  return d >= s.start && d <= s.end;
};

/** Puzzles where every slot of the set was played. */
function fullDays(results: readonly GameResult[]): number[] {
  const byPuzzle = new Map<number, Set<string>>();
  for (const r of results) if (r.mode === "daily" && r.puzzle) (byPuzzle.get(r.puzzle) ?? byPuzzle.set(r.puzzle, new Set()).get(r.puzzle)!).add(r.gameId);
  return [...byPuzzle.entries()].filter(([p, ids]) => gamesForPuzzle(p).every((g) => ids.has(g))).map(([p]) => p);
}

/** Results that beat an earlier score in the same game (first plays don't count). */
function personalBests(results: readonly GameResult[]): GameResult[] {
  const best = new Map<string, number>();
  const out: GameResult[] = [];
  for (const r of [...results].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt))) {
    const prev = best.get(r.gameId);
    if (prev !== undefined && r.score > prev) out.push(r);
    best.set(r.gameId, Math.max(prev ?? -1, r.score));
  }
  return out;
}

/** Days where you beat your usual score in every game of the Daily Set. */
export function perfectDays(results: readonly GameResult[]): number[] {
  const ref = makeReference(results);
  return fullDays(results).filter((p) => {
    const games = gamesForPuzzle(p);
    return games.every((g) => {
      const r = results.find((x) => x.mode === "daily" && x.puzzle === p && x.gameId === g);
      const hasHistory = results.some((x) => x.gameId === g && x !== r && x.mode !== "ghost" && dayOf(x) < dateKeyForPuzzle(p));
      return !!r && hasHistory && r.score > ref(g, p);
    });
  });
}

/** Runs the game itself called flawless: no miss at all (only games that track misses report it). */
export const perfectRuns = (results: readonly GameResult[]) => results.filter((r) => r.perfect === true);

/** Number of perfect runs needed for the Flawless achievement. */
export const FLAWLESS_AT = 5;

/** The flag games; a scored run in any of them counts for its theme (no theme saved = World). */
export const FLAG_GAMES = ["flags", "flagrush", "findflag"] as const;
export function flagThemesDone(results: readonly GameResult[]): Set<string> {
  const ids = new Set<string>(FLAG_THEMES.map((t) => t.id));
  const done = new Set<string>();
  for (const r of results) if ((FLAG_GAMES as readonly string[]).includes(r.gameId) && r.score > 0 && r.mode !== "ghost") done.add(r.theme && ids.has(r.theme) ? r.theme : "world");
  return done;
}

const ghostWins = (rs: readonly GameResult[]) => rs.filter((r) => r.mode === "ghost" && r.ghost && r.score > r.ghost.score);

/** Longest run of played days inside a date range (a frozen day keeps it alive but doesn't add). */
function longestRun(results: readonly GameResult[], today: number, from: string, to: string): number {
  const info = streakInfo(results, today);
  let run = 0;
  let best = 0;
  for (let p = 1; p <= today; p++) {
    const key = dateKeyForPuzzle(p);
    if (key < from || key > to) continue;
    const st = info.dayState(p);
    if (st === "played") best = Math.max(best, ++run);
    else if (st !== "frozen" && st !== "today") run = 0;
  }
  return best;
}

const mk = (id: string, title: string, description: string, glyph: Glyph, goal: number, progress: number, season?: number): Achievement => ({
  id, title, description, glyph, goal, season, progress: Math.min(goal, progress), done: progress >= goal,
});

export function seasonAchievements(season: Season, ctx: Ctx): Achievement[] {
  const rs = ctx.results.filter(inSeason(season));
  const n = season.number;
  const id = (k: string) => `s${n}:${k}`;
  const dailyDays = new Set(rs.filter((r) => r.mode === "daily").map((r) => r.puzzle)).size;
  const full = fullDays(rs).length;
  const cats = new Set(rs.map((r) => LIVE_GAMES.find((g) => g.id === r.gameId)?.category).filter(Boolean)).size;
  const themes = fullDays(rs).filter((p) => themeFor(p)).length;
  const pbs = personalBests(ctx.results).filter(inSeason(season)).length;
  const run = longestRun(ctx.results, ctx.today, season.start, season.end);
  const climbs = (ctx.league?.history ?? []).filter((h) => h.moved === "up" && h.rank !== null).length;
  const hard = rs.filter((r) => r.difficulty === "hard" && r.score > 0).length;
  return [
    mk(id("regular"), "Regular", "Play the Daily on 15 days this season.", "sun", 15, dailyDays, n),
    mk(id("fullhouse"), "Full house", "Finish the whole Daily Set on 10 days.", "grid", 10, full, n),
    mk(id("allround"), "All-rounder", `Play a game from all ${CATEGORIES.length} categories.`, "compass", CATEGORIES.length, cats, n),
    mk(id("onfire"), "On fire", "Keep a 7-day streak going this season.", "flame", 7, run, n),
    mk(id("ghosts"), "Ghost hunter", "Win 5 ghost duels against yesterday's best.", "ghost", 5, ghostWins(rs).length, n),
    mk(id("theme"), "Theme fan", "Finish 2 theme days.", "star", 2, themes, n),
    mk(id("pbs"), "Better every day", "Set 10 personal bests.", "bolt", 10, pbs, n),
    mk(id("climber"), "Climber", "Finish a week in the top 5 of your league.", "mountain", 1, climbs, n),
    mk(id("hard"), "Hard mode", "Score on Hard difficulty 3 times.", "shield", 3, hard, n),
  ];
}

export function permanentAchievements(ctx: Ctx): Achievement[] {
  const rs = ctx.results;
  const daily = rs.filter((r) => r.mode === "daily");
  const s = streakInfo(rs, ctx.today);
  const distinct = new Set(rs.map((r) => r.gameId)).size;
  return [
    mk("first", "First steps", "Play your first Daily challenge.", "star", 1, daily.length),
    mk("set", "Complete set", "Finish a whole Daily Set.", "grid", 1, fullDays(rs).length),
    mk("streak3", "Warming up", "Reach a 3-day streak.", "flame", 3, s.best),
    mk("streak7", "A full week", "Reach a 7-day streak.", "flame", 7, s.best),
    mk("streak30", "Unbroken", "Reach a 30-day streak.", "flame", 30, s.best),
    mk("explorer", "Explorer", "Play 20 different games.", "compass", 20, distinct),
    mk("collector", "Completionist", `Play all ${LIVE_GAMES.length} games.`, "crown", LIVE_GAMES.length, distinct),
    mk("friend", "Better together", "Add a friend with their code.", "people", 1, ctx.player.friends.length),
    mk("founder", "League founder", "Create a private league.", "medal", 1, ctx.player.leagues.length),
    mk("ghost1", "Spooked", "Win your first ghost duel.", "ghost", 1, ghostWins(rs).length),
    mk("gems", "Gem hunter", `Collect all ${GEMS.length} kinds of gem by finishing Daily Sets.`, "crown", GEMS.length, new Set(fullDays(rs).map((p) => gemOfDay(p).id)).size),
    mk("perfect", "Perfect day", "Beat your usual score in all three games of one Daily Set.", "sun", 1, perfectDays(rs).length),
    mk("flagexpert", "Flag expert", `Score in a flag game in all ${FLAG_THEMES.length} flag themes, from World to Lookalikes.`, "flag", FLAG_THEMES.length, flagThemesDone(rs).size),
    mk("flawless", "Flawless", `Finish ${FLAWLESS_AT} games without a single miss.`, "sparkle", FLAWLESS_AT, perfectRuns(rs).length),
  ];
}

export function allAchievements(ctx: Ctx): { season: Season; seasonal: Achievement[]; permanent: Achievement[] } {
  const season = seasonOfDate(ctx.todayKey);
  return { season, seasonal: seasonAchievements(season, ctx), permanent: permanentAchievements(ctx) };
}

/** Earn this many of a season's achievements for its badge. */
export const SEASON_BADGE_AT = 5;

/** The locked achievements you're closest to, for a gentle nudge. */
export function closestLocked(list: readonly Achievement[], n = 3): Achievement[] {
  return list
    .filter((a) => !a.done && a.progress > 0)
    .sort((a, b) => b.progress / b.goal - a.progress / a.goal || a.goal - a.progress - (b.goal - b.progress))
    .slice(0, n);
}
