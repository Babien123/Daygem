import { gameById } from "@/games/registry";
import { GEMS } from "./gem-list";
import { dateKeyOf, dailySeed } from "./daily";
import type { FriendCard } from "./player";
import { gamesForPuzzle } from "./schedule";
import { createRng, hashString } from "./rng";
import { dateKeyForPuzzle, puzzlesOfWeek, weekOf } from "./theme";
import type { CategoryId, GameResult } from "./types";
import { syntheticTimeline, type Timeline } from "./timeline";

/**
 * Weekly leagues, played locally until accounts exist.
 *
 *  - Your group: you plus 24 practice rivals. Rivals are generated per week and tier, and play "at
 *    your level": their score in a game is your own typical score in it (the median of your earlier
 *    days) times their skill and the day's form. Each tier up makes the group stronger, so climbing
 *    means really improving.
 *  - Private leagues: you plus friends added by friend code. Their scores are real.
 *
 * Points follow the rule on the Leagues page: each game you play earns 0..100 by the share of the
 * group you beat in it, a day is the sum, and your best five days make the week.
 */

/** League tiers are gems, cheapest first (see gem-list.ts). The index is what is stored, so the old names map 1:1. */
export const TIERS = GEMS.map((g) => g.name);
export const GROUP_SIZE = 25;
export const MOVE_ZONE = 5;
export const BEST_DAYS = 5;

/** Rough "solid player" scores, used only before you've played a game yourself. */
const TYPICAL: Record<string, number> = {
  landmass: 2200, warmer: 900, truescale: 2600, outline: 1500, echo: 1800, hue: 650, afterimage: 1400,
  flinch: 2400, sweetspot: 1200, thread: 2200, crowns: 1500, blackout: 1500, freehand: 1800, bisect: 1700,
  quartets: 400, linkword: 1500, tint: 220, earlier: 1400, quickfire: 900, stack: 450,
};
export const typicalScore = (gameId: string) => TYPICAL[gameId] ?? 1000;

export type MemberKind = "you" | "friend" | "player" | "rival";
export type RivalStyle = "steady" | "streaky" | "rising" | "specialist" | "nightowl";

/** A practice rival's character: how their form behaves and how they look. */
export interface Persona {
  style: RivalStyle;
  label: string;
  blurb: string;
  /** Avatar colour (oklch hue). */
  hue: number;
  /** Avatar pattern, 0..3. */
  pattern: number;
  /** Their strongest category (specialists are much better here). */
  favourite: CategoryId;
}

export interface Member {
  id: string;
  name: string;
  kind: MemberKind;
  persona?: Persona;
  score: (puzzle: number, gameId: string) => number | null;
  /** Rivals: their form on a day (1 = their usual), whether or not they've played yet. */
  form?: (puzzle: number, gameId: string) => number;
}

export const STYLES: Record<RivalStyle, { label: string; blurb: string }> = {
  steady: { label: "Steady", blurb: "Rarely brilliant, almost never bad. Hard to shake off." },
  streaky: { label: "Streaky", blurb: "Huge days and terrible days. Anything can happen." },
  rising: { label: "On the rise", blurb: "Starts the week slow and gets better every day." },
  specialist: { label: "Specialist", blurb: "Very strong in a favourite category, weaker elsewhere." },
  nightowl: { label: "Night owl", blurb: "Plays late in the evening. Watch the table after dinner." },
};
const STYLE_ORDER: RivalStyle[] = ["steady", "streaky", "rising", "specialist", "nightowl"];
const FAVOURITES: CategoryId[] = ["geography", "memory", "reaction", "logic", "spatial", "observation", "estimation", "knowledge", "words", "numbers", "arcade"];

const RIVAL_NAMES = [
  "Mika", "Ines", "Ravi", "Noor", "Tomasz", "Elif", "Jonas", "Aiko", "Sanna", "Diego", "Lena", "Kofi", "Maja", "Arjun",
  "Freya", "Mateo", "Yara", "Oskar", "Leila", "Henrik", "Zoe", "Emil", "Priya", "Lucas", "Ingrid", "Sami", "Nora", "Felix",
  "Amara", "Viktor", "Selin", "Hugo", "Wren", "Tariq", "Ebba", "Kai", "Ana", "Linus", "Mei", "Rafael", "Iris", "Otto",
  "Hana", "Leon", "Saga", "Omar", "Clara", "Nils", "Esme", "Bruno", "Alma", "Theo", "Juno", "Malik", "Vera", "Axel",
];
const SUFFIX = ["", "", "", "", "_k", ".j", "77", "_m", "", "88", "_x", "", "", "_v", "", "", "21", ""];

/**
 * Your reference score for a game on a day: the median of everything you scored in it before that
 * day. Using only earlier days means a good day today really does beat the field.
 */
export function makeReference(results: readonly GameResult[]) {
  const byGame = new Map<string, { day: string; score: number }[]>();
  for (const r of results) {
    if (r.mode === "ghost" || (r.difficulty && r.difficulty !== "normal")) continue;
    const day = r.mode === "daily" && r.puzzle ? dateKeyForPuzzle(r.puzzle) : dateKeyOf(new Date(r.finishedAt));
    const list = byGame.get(r.gameId) ?? [];
    list.push({ day, score: r.score });
    byGame.set(r.gameId, list);
  }
  const cache = new Map<string, number>();
  return (gameId: string, puzzle: number): number => {
    const k = `${gameId}:${puzzle}`;
    const hit = cache.get(k);
    if (hit !== undefined) return hit;
    const until = dateKeyForPuzzle(puzzle);
    const scores = (byGame.get(gameId) ?? []).filter((x) => x.day < until).map((x) => x.score).sort((a, b) => a - b);
    const v = scores.length ? scores[Math.floor((scores.length - 1) / 2)]! : typicalScore(gameId);
    cache.set(k, Math.max(1, v));
    return cache.get(k)!;
  };
}

/** The 24 practice rivals of a week and tier. */
export function rivalsFor(
  week: number,
  tier: number,
  ref: (gameId: string, puzzle: number) => number,
  today: number,
  dayFraction: number,
  opts: { seed?: string; count?: number } = {},
): Member[] {
  const rng = createRng(opts.seed ?? `rivals:${week}:${tier}`);
  const names = rng.shuffle(RIVAL_NAMES).slice(0, GROUP_SIZE - 1);
  const all = names.map((base, i): Member => {
    const name = base + rng.pick(SUFFIX);
    // Spread from clearly weaker to clearly stronger; higher tiers are a little tougher.
    const skill = 0.55 + (i / (GROUP_SIZE - 2)) * 0.6 + rng.range(-0.04, 0.04) + tier * 0.07;
    const activity = rng.range(0.55, 0.97);
    const id = opts.seed ? `rival:${opts.seed}:${i}` : `rival:${week}:${tier}:${i}`;
    const style = STYLE_ORDER[(i * 7 + hashString(id)) % STYLE_ORDER.length]!;
    const persona: Persona = {
      style,
      ...STYLES[style],
      hue: Math.round(rng.range(0, 360)),
      pattern: rng.int(0, 3),
      favourite: rng.pick(FAVOURITES),
    };
    const late = style === "nightowl";
    const formOf = (puzzle: number, gameId: string) => {
      const h = (salt: string) => hashString(`${id}:${puzzle}:${salt}`) / 4294967296;
      switch (style) {
        case "steady":
          return 0.93 + 0.14 * h(`form:${gameId}`);
        case "streaky":
          return 0.6 + 0.8 * h(`form:${gameId}`) + (h(`spike:${gameId}`) > 0.85 ? 0.3 : 0);
        case "rising": {
          const weekday = (puzzlesOfWeek(puzzle).indexOf(puzzle) + 7) % 7;
          return 0.78 + weekday * 0.06 + 0.12 * h(`form:${gameId}`);
        }
        case "specialist":
          return (gameById(gameId)?.category === persona.favourite ? 1.3 : 0.88) * (0.9 + 0.2 * h(`form:${gameId}`));
        default:
          return 0.8 + 0.4 * h(`form:${gameId}`) + (h(`spike:${gameId}`) > 0.92 ? 0.25 : 0);
      }
    };
    return {
      id,
      name,
      kind: "rival" as const,
      persona,
      form: formOf,
      score: (puzzle, gameId) => {
        const h = (salt: string) => hashString(`${id}:${puzzle}:${salt}`) / 4294967296;
        if (puzzle > today || h("active") > activity) return null;
        if (puzzle === today) {
          // Night owls play in the evening; everyone else spreads over the day.
          const at = late ? 0.72 + 0.26 * h("time") : h("time");
          if (at > Math.min(1, dayFraction * 1.25 + 0.05)) return null;
        }
        return Math.round(ref(gameId, puzzle) * skill * formOf(puzzle, gameId));
      },
    };
  });
  const count = opts.count ?? all.length;
  if (count >= all.length) return all;
  if (count <= 0) return [];
  // Keep the spread from weak to strong when only a few spots are left.
  return Array.from({ length: count }, (_, k) => all[Math.round(((k + 0.5) * all.length) / count - 0.5)]!);
}

export function youMember(results: readonly GameResult[], name: string): Member {
  const map = new Map<string, number>();
  for (const r of results) if (r.mode === "daily" && r.puzzle) map.set(`${r.puzzle}:${r.gameId}`, r.score);
  return { id: "you", name, kind: "you", score: (p, g) => map.get(`${p}:${g}`) ?? null };
}

export function friendMember(f: FriendCard): Member {
  return { id: f.id, name: f.name, kind: "friend", score: (p, g) => f.days[p]?.[g] ?? null };
}

export interface Row {
  member: Member;
  /** Points per day of the week (Monday first); null = didn't play. */
  days: (number | null)[];
  total: number;
  rank: number;
  daysPlayed: number;
}

/** Points per member for one day: each game shares 0..100 by the fraction of other players beaten. */
export function dayPoints(members: readonly Member[], puzzle: number): Map<string, number> {
  const out = new Map<string, number>();
  for (const g of gamesForPuzzle(puzzle)) {
    const played = members.flatMap((m) => {
      const s = m.score(puzzle, g);
      return s === null ? [] : [{ m, s }];
    });
    for (const { m, s } of played) {
      const beaten = played.filter((o) => o.s < s).length + 0.5 * (played.filter((o) => o.s === s).length - 1);
      const pts = played.length === 1 ? 100 : Math.round((100 * beaten) / (played.length - 1));
      out.set(m.id, (out.get(m.id) ?? 0) + pts);
    }
  }
  return out;
}

export function weekTable(members: readonly Member[], anyPuzzleOfWeek: number, today: number): Row[] {
  return periodTable(members, puzzlesOfWeek(anyPuzzleOfWeek), today, BEST_DAYS);
}

/** A table over any run of days (a week or a month): points per day and the best `bestDays` total. */
export function periodTable(members: readonly Member[], puzzles: readonly number[], today: number, bestDays: number): Row[] {
  const perDay = puzzles.map((p) => (p >= 1 && p <= today ? dayPoints(members, p) : new Map<string, number>()));
  const rows = members.map((member) => {
    const days = perDay.map((d) => d.get(member.id) ?? null);
    const best = days.filter((x): x is number => x !== null).sort((a, b) => b - a).slice(0, bestDays);
    return { member, days, total: best.reduce((a, b) => a + b, 0), rank: 0, daysPlayed: best.length };
  });
  // Ties: real people before practice rivals, then by name, so every member sees the same order.
  const real = (m: Member) => (m.kind === "rival" ? 1 : 0);
  rows.sort((a, b) => b.total - a.total || real(a.member) - real(b.member) || a.member.name.localeCompare(b.member.name) || a.member.id.localeCompare(b.member.id));
  rows.forEach((r, i) => (r.rank = i + 1));
  return rows;
}

export interface LeagueState {
  tier: number; // 0-based index into TIERS
  week: number;
  rows: Row[];
  you: Row;
  /** What happened in each past week, newest last. */
  history: { week: number; tier: number; rank: number | null; moved: "up" | "down" | "stay" | "idle" }[];
}

const fractionOfDay = (now: Date) => (now.getHours() * 60 + now.getMinutes()) / 1440;

/** Your public group this week, replaying every earlier week to find your tier. */
export function leagueState(results: readonly GameResult[], name: string, today: number, now = new Date()): LeagueState {
  const ref = makeReference(results);
  const you = youMember(results, name);
  const first = weekOf(1);
  const current = weekOf(today);
  let tier = 0;
  const history: LeagueState["history"] = [];
  for (let w = first; w < current; w++) {
    const p = 1 + (w - first) * 7; // a puzzle inside week w
    const rows = weekTable([you, ...rivalsFor(w, tier, ref, today, 1)], p, today);
    const me = rows.find((r) => r.member.kind === "you")!;
    if (me.daysPlayed === 0) {
      history.push({ week: w, tier, rank: null, moved: "idle" });
      continue;
    }
    const moved = me.rank <= MOVE_ZONE && tier < TIERS.length - 1 ? "up" : me.rank > GROUP_SIZE - MOVE_ZONE && tier > 0 ? "down" : "stay";
    history.push({ week: w, tier, rank: me.rank, moved });
    tier += moved === "up" ? 1 : moved === "down" ? -1 : 0;
  }
  const rows = weekTable([you, ...rivalsFor(current, tier, ref, today, fractionOfDay(now))], today, today);
  return { tier, week: current, rows, you: rows.find((r) => r.member.kind === "you")!, history };
}

/** A private league's table this week: you and its friends. */
export function privateTable(results: readonly GameResult[], name: string, friends: readonly FriendCard[], memberIds: readonly string[], today: number): Row[] {
  const members = [youMember(results, name), ...friends.filter((f) => memberIds.includes(f.id)).map(friendMember)];
  return weekTable(members, today, today);
}

export interface Ghost {
  name: string;
  kind: MemberKind;
  score: number;
  /** How long their run took, for pacing the ghost during the duel. */
  durationMs: number;
  /** Their score over time: recorded for your own runs, otherwise a seeded believable run. */
  timeline: Timeline;
  persona?: Persona;
}

/** Yesterday's best run on a game: you, a friend, or the top of your group that week. */
export function bestGhost(results: readonly GameResult[], name: string, friends: readonly FriendCard[], puzzle: number, today: number, gameId: string): Ghost | null {
  if (puzzle < 1) return null;
  const ref = makeReference(results);
  // Tier that week: replay the league up to then (cheap).
  const state = leagueState(results, name, puzzle, new Date(`${dateKeyForPuzzle(puzzle)}T23:59:00`));
  const rivals = rivalsFor(weekOf(puzzle), state.tier, ref, today, 1);
  const game = gameById(gameId);
  const baseMs = (game?.durationSec ?? 60) * 1000 * 0.85;
  // Your run of the shared puzzle itself: a better replay was another puzzle, so it can't be raced here.
  const shared = dailySeed(puzzle, gameId);
  const mine = results.find((r) => r.mode !== "ghost" && r.gameId === gameId && r.seed === shared) ?? results.find((r) => r.mode === "daily" && !r.replay && r.puzzle === puzzle && r.gameId === gameId);
  const synth = (key: string, score: number, ms: number) => syntheticTimeline(`${key}:${puzzle}:${gameId}`, score, ms);
  const candidates: Ghost[] = [
    ...(mine ? [{ name: "Your run", kind: "you" as const, score: mine.score, durationMs: mine.durationMs, timeline: mine.timeline && mine.timeline.length > 2 ? mine.timeline : synth("you", mine.score, mine.durationMs) }] : []),
    ...friends.flatMap((f) => {
      const s = f.days[puzzle]?.[gameId];
      return s === undefined ? [] : [{ name: f.name, kind: "friend" as const, score: s, durationMs: baseMs, timeline: synth(f.id, s, baseMs) }];
    }),
    ...rivals.flatMap((m) => {
      const s = m.score(puzzle, gameId);
      if (s === null) return [];
      const ms = baseMs * (0.85 + (hashString(m.id) % 30) / 100);
      return [{ name: m.name, kind: "rival" as const, score: s, durationMs: ms, timeline: synth(m.id, s, ms), persona: m.persona }];
    }),
  ];
  if (!candidates.length) return null;
  return candidates.reduce((a, b) => (b.score > a.score ? b : a));
}

/**
 * Today's toughest game: the one where the fewest players in your group are on or above their
 * usual form. Uses the whole day's form, so it doesn't jump around as people play.
 */
export function toughestToday(results: readonly GameResult[], today: number): { gameId: string; aboveUsual: number } | null {
  const games = gamesForPuzzle(today);
  if (games.length < 2) return null;
  const ref = makeReference(results);
  // Tier doesn't change form, so tier 0 is fine here.
  const rivals = rivalsFor(weekOf(today), 0, ref, today, 1);
  const rows = games.map((g) => ({ gameId: g, aboveUsual: rivals.filter((m) => (m.form?.(today, g) ?? 1) >= 1).length / rivals.length }));
  return rows.reduce((a, b) => (b.aboveUsual < a.aboveUsual ? b : a));
}


/**
 * A shared reference for a real group: the median of what the group's real players scored in a game
 * on earlier days. Everyone in the group sees the same rivals because this only uses group data.
 */
export function groupReference(scores: readonly { gameId: string; puzzle: number; score: number }[]) {
  const byGame = new Map<string, { puzzle: number; score: number }[]>();
  for (const x of scores) (byGame.get(x.gameId) ?? byGame.set(x.gameId, []).get(x.gameId)!).push(x);
  const cache = new Map<string, number>();
  return (gameId: string, puzzle: number): number => {
    const k = `${gameId}:${puzzle}`;
    const hit = cache.get(k);
    if (hit !== undefined) return hit;
    const before = (byGame.get(gameId) ?? []).filter((x) => x.puzzle < puzzle).map((x) => x.score).sort((a, b) => a - b);
    const v = before.length ? before[Math.floor((before.length - 1) / 2)]! : typicalScore(gameId);
    cache.set(k, Math.max(1, v));
    return cache.get(k)!;
  };
}
