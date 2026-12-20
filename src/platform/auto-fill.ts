import type { CategoryId, PlayableGame } from "./types";
import { createRng } from "./rng";

/**
 * "Fill the coming week" on the admin page: suggests a good Daily Set for each open day.
 *
 * The rules (same shape as Gustav's fixed sets, with more variety):
 *  - slot 1 is a geography game, slot 2 a memory game (SITE.dailyFeatured), slot 3 rotates
 *    through the other quick categories, reaction more often than the rest;
 *  - no game comes back within REPEAT_DAYS days (counting days already set), and slot 3 never has
 *    the same category two days in a row;
 *  - nothing long (over MAX_SECONDS) and no sound games (many people play muted);
 *  - games players come back to and finish are preferred, then games from the curated daily pool,
 *    then brand-new games get a small boost so they are seen;
 *  - the whole set stays under MAX_SET_SECONDS so a day is a few minutes, not a quarter of an hour.
 * Pure and seeded by the first date, so the page shows the same suggestion on every load.
 */

export const REPEAT_DAYS = 14;
export const MAX_SECONDS = 150;
export const MAX_SET_SECONDS = 330;
const THIRD: readonly CategoryId[] = ["reaction", "logic", "observation", "estimation", "words", "numbers", "spatial", "knowledge", "arcade"];
const THIRD_WEIGHT: Partial<Record<CategoryId, number>> = { reaction: 4 };

export interface GameStats {
  players: number;
  repeatPlayers: number;
  dailyStarted: number;
  dailyFinished: number;
}

export interface FillInput {
  /** First day to fill (YYYY-MM-DD), normally tomorrow. */
  start: string;
  days: number;
  games: readonly PlayableGame[];
  /** Trios already decided (hand picks inside the range, and the days before it for repeat checks). */
  known: (dateKey: string) => readonly string[] | undefined;
  /** Days inside the range that must keep their games (hand-picked). */
  locked: (dateKey: string) => boolean;
  stats?: ReadonlyMap<string, GameStats>;
  dailyPool?: readonly string[];
  newGames?: ReadonlySet<string>;
}

export interface FillDay {
  dateKey: string;
  games: [string, string, string];
  /** True when the day kept its hand pick. */
  kept: boolean;
}

export const addDays = (dateKey: string, n: number) => {
  const d = new Date(`${dateKey}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** How much we'd like this game in a daily, before repeat rules. */
export function appeal(g: PlayableGame, input: Pick<FillInput, "stats" | "dailyPool" | "newGames">): number {
  let w = 1;
  if (input.dailyPool?.includes(g.id)) w += 1;
  if (input.newGames?.has(g.id)) w += 0.6;
  const st = input.stats?.get(g.id);
  if (st && st.players >= 5) {
    w += 1.6 * (st.repeatPlayers / st.players);
    if (st.dailyStarted >= 5) w += 1.2 * (st.dailyFinished / st.dailyStarted) - 0.6;
  }
  return Math.max(0.1, w);
}

export function suggestWeek(input: FillInput): FillDay[] {
  const rng = createRng(`autofill:${input.start}`);
  const eligible = input.games.filter((g) => g.category !== "sound" && g.durationSec <= MAX_SECONDS);
  const byCat = (c: CategoryId) => eligible.filter((g) => g.category === c);
  const catOf = new Map(input.games.map((g) => [g.id, g.category]));
  const duration = new Map(input.games.map((g) => [g.id, g.durationSec]));

  // Last day each game was (or will be) in a set, from the days before the range.
  const lastSeen = new Map<string, number>();
  for (let i = -REPEAT_DAYS; i < 0; i++) for (const id of input.known(addDays(input.start, i)) ?? []) lastSeen.set(id, i);
  let prevThird = catOf.get(input.known(addDays(input.start, -1))?.[2] ?? "");

  const weighted = <T,>(items: readonly T[], weight: (t: T) => number): T | undefined => {
    const ws = items.map(weight);
    const total = ws.reduce((a, b) => a + b, 0);
    if (!items.length || total <= 0) return items.length ? rng.pick(items) : undefined;
    let r = rng.next() * total;
    for (let i = 0; i < items.length; i++) if ((r -= ws[i]!) <= 0) return items[i];
    return items[items.length - 1];
  };

  /** The best fresh game from a list; falls back to the one seen longest ago when all were used recently. */
  const choose = (pool: readonly PlayableGame[], day: number, taken: readonly string[], budget: number): string | undefined => {
    const open = pool.filter((g) => !taken.includes(g.id) && g.durationSec <= budget);
    const fresh = open.filter((g) => lastSeen.get(g.id) === undefined || day - lastSeen.get(g.id)! >= REPEAT_DAYS);
    if (fresh.length) return weighted(fresh, (g) => appeal(g, input))?.id;
    return [...open].sort((a, b) => (lastSeen.get(a.id) ?? -999) - (lastSeen.get(b.id) ?? -999))[0]?.id;
  };

  // Days inside the range that are locked count for repeats too, so the suggestion works around them.
  for (let i = 0; i < input.days; i++) {
    const d = addDays(input.start, i);
    if (input.locked(d)) for (const id of input.known(d) ?? []) if (!lastSeen.has(id) || lastSeen.get(id)! < i) lastSeen.set(id, i);
  }

  const out: FillDay[] = [];
  for (let i = 0; i < input.days; i++) {
    const dateKey = addDays(input.start, i);
    const kept = input.locked(dateKey) ? input.known(dateKey) : undefined;
    if (kept && kept.length === 3) {
      out.push({ dateKey, games: [kept[0]!, kept[1]!, kept[2]!], kept: true });
      prevThird = catOf.get(kept[2]!);
      continue;
    }
    const geo = choose(byCat("geography"), i, [], MAX_SECONDS)!;
    const mem = choose(byCat("memory"), i, [geo], MAX_SECONDS)!;
    const budget = MAX_SET_SECONDS - (duration.get(geo) ?? 0) - (duration.get(mem) ?? 0);
    const cats = THIRD.filter((c) => c !== prevThird && byCat(c).some((g) => g.durationSec <= budget));
    let third: string | undefined;
    for (let tries = 0; tries < 4 && !third; tries++) {
      const cat = weighted(cats, (c) => THIRD_WEIGHT[c] ?? 1);
      if (cat) third = choose(byCat(cat), i, [geo, mem], budget);
    }
    third ??= choose(eligible.filter((g) => THIRD.includes(g.category)), i, [geo, mem], MAX_SECONDS)!;
    const games: [string, string, string] = [geo, mem, third];
    for (const id of games) lastSeen.set(id, i);
    prevThird = catOf.get(third);
    out.push({ dateKey, games, kept: false });
  }
  return out;
}
