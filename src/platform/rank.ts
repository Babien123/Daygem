import { type BoardRange, rangeInfo } from "./board-range";

/**
 * Placement on the results screen: where a run puts you, in words. Pure, so it's easy to test.
 *
 * Sources, best first:
 *   today   the real board for this game: your best run among everyone's best, for a day, week, month or ever
 *   league  your league's players on this daily (when the server has no place for you)
 *   runs    free play: this run among your own runs of the game
 *   ghost   a ghost duel: you against the run you raced
 */

/** 1st, 2nd, 3rd, 4th, 11th, 12th, 13th, 21st, 101st, 111th... */
export function ordinal(n: number): string {
  const v = Math.abs(Math.trunc(n));
  const tens = v % 100;
  const suffix = tens >= 11 && tens <= 13 ? "th" : (["th", "st", "nd", "rd"][v % 10] ?? "th");
  return `${v.toLocaleString("en-US")}${suffix}`;
}

/** Just the ending, for a number that is drawn on its own (the rolling digits). */
export function ordinalSuffix(n: number): string {
  return ordinal(n).replace(/^[\d,]+/, "");
}

/** Below this many players a percentage or a curve says nothing honest. */
export const MIN_CROWD = 20;

export interface Distribution {
  /** Score at the left edge of the first bucket and the right edge of the last. */
  lo: number;
  hi: number;
  counts: number[];
}

export interface Neighbour {
  rank: number;
  name: string;
  score: number;
  you?: true;
}

/** What a run just finished did on a board: whether it counted, and where you stood without it. */
export interface RunEffect {
  status: string;
  score: number;
  previousBest: number | null;
  previousRank: number | null;
}

export type BoardPlacement = Extract<Placement, { kind: "today" }>;

export type Placement =
  | {
      kind: "today";
      /** Which board. Missing means today's. */
      range?: BoardRange;
      rank: number;
      /** Your best score in the range: the one on the board. */
      score?: number;
      players: number;
      /** Whoever leads the board. */
      leader?: Neighbour | null;
      run?: RunEffect | null;
      /** Every run of this game today, dailies and free play. Extra colour only. */
      runs?: number | null;
      dist?: Distribution | null;
      median?: number | null;
      best?: number | null;
      near?: Neighbour[];
    }
  | { kind: "league"; rank: number; players: number }
  | { kind: "runs"; rank: number; runs: number }
  | { kind: "ghost"; name: string; margin: number }
  /** A missed day caught up: the streak it saved, or the freeze it gave back. */
  | { kind: "streak"; saved: "streak" | "freeze"; days: number };

/** "Top 5%": the share of players at your place or better, never 0%. */
export function topPercent(rank: number, players: number): number {
  if (players <= 0) return 100;
  return Math.min(100, Math.max(1, Math.ceil((rank / players) * 100)));
}

/** "Better than 31%": the share of the other players you beat. */
export function betterThanPercent(rank: number, players: number): number {
  if (players <= 1) return 0;
  return Math.max(0, Math.min(100, Math.round(((players - rank) / (players - 1)) * 100)));
}

export type Tier = "gold" | "top" | "upper" | "rest";

export interface PlacementText {
  /** Small caps line above the headline. */
  label: string;
  /** The hero: "12th place". */
  headline: string;
  /** The number inside the headline that rolls, when there is one. */
  rank: number | null;
  /** Where the roll starts (last place). */
  from: number | null;
  /** "out of 248 players who played Outline today". `strong` is the part set in white. */
  sub: { before: string; strong: string; after: string } | null;
  /** "Top 5% · 3,412 runs played today". Null when there is nothing honest to say. */
  pill: string | null;
  tier: Tier;
  /** Whether a curve of everyone's scores may be drawn. */
  crowd: boolean;
  /** One sentence for screen readers. */
  spoken: string;
}

const n = (x: number) => x.toLocaleString("en-US");

/** The words for a placement. `title` is the game's name. */
export function placementText(p: Placement, title: string): PlacementText {
  if (p.kind === "ghost") {
    const won = p.margin > 0;
    const tie = p.margin === 0;
    const who = p.name === "You" ? "yesterday's you" : p.name;
    return {
      label: "Ghost duel",
      headline: tie ? "Dead heat" : won ? "You won" : "So close",
      rank: null,
      from: null,
      sub: tie ? { before: "Level with ", strong: who, after: "" } : won ? { before: "You beat ", strong: who, after: ` by ${n(p.margin)}` } : { before: "", strong: who, after: ` wins by ${n(-p.margin)}` },
      pill: null,
      tier: won ? "top" : "rest",
      crowd: false,
      spoken: tie ? `Level with ${who}.` : won ? `You beat ${who} by ${n(p.margin)}.` : `${who} wins by ${n(-p.margin)}.`,
    };
  }
  if (p.kind === "streak") {
    const headline = p.saved === "streak" ? "Streak saved" : "Freeze is back";
    const days = `${n(p.days)} ${p.days === 1 ? "day" : "days"}`;
    return {
      label: "Yesterday caught up",
      headline,
      rank: null,
      from: null,
      sub: { before: "", strong: days, after: " in a row" },
      pill: null,
      tier: "top",
      crowd: false,
      spoken: `${headline}. ${days} in a row.`,
    };
  }
  if (p.kind === "runs") {
    const first = p.runs <= 1;
    return {
      label: first ? "Free play" : "Among your runs",
      headline: first ? "First run" : p.rank === 1 ? "Your best run" : `Your ${ordinal(p.rank)} best`,
      rank: first || p.rank === 1 ? null : p.rank,
      from: first || p.rank === 1 ? null : p.runs,
      sub: first ? { before: "The score to beat next time", strong: "", after: "" } : { before: "of ", strong: `${n(p.runs)} runs`, after: ` of ${title}` },
      pill: null,
      tier: !first && p.rank === 1 ? "gold" : "rest",
      crowd: false,
      spoken: first ? `Your first run of ${title}.` : `Your ${ordinal(p.rank)} best of ${n(p.runs)} runs of ${title}.`,
    };
  }
  const { rank, players } = p;
  const crowd = players >= MIN_CROWD;
  const top = topPercent(rank, players);
  const tier: Tier = !crowd ? (rank === 1 && players > 1 ? "gold" : "rest") : rank <= 3 || top <= 1 ? "gold" : top <= 10 ? "top" : top <= 50 ? "upper" : "rest";
  const range = rangeInfo((p.kind === "today" && p.range) || "day");
  const ever = range.id === "all";
  const where = p.kind === "league" ? "in your league today" : ever ? (crowd ? `who ever played ${title}` : "so far") : crowd ? `who played ${title} ${range.when}` : `so far ${range.when}`;
  const who = `${n(players)} ${players === 1 ? "player" : "players"}`;
  const parts: string[] = [];
  // A share of three players is noise; and in the lower half "Top 69%" would read as a taunt.
  // And "Better than 0%" helps nobody: at the very bottom the place speaks for itself.
  const better = betterThanPercent(rank, players);
  if (crowd && top <= 50) parts.push(`Top ${top}%`);
  else if (crowd && better >= 5) parts.push(`Better than ${better}%`);
  if (p.kind === "today" && typeof p.runs === "number" && p.runs > 0) parts.push(`${n(p.runs)} ${p.runs === 1 ? "run" : "runs"} played today`);
  return {
    label: p.kind === "league" ? "Your place in your league" : crowd && top > 75 && range.id === "day" ? "Tough one today" : `Your place ${range.place}`,
    headline: `${ordinal(rank)} place`,
    rank,
    from: players,
    sub: players === 1 ? { before: "You're the ", strong: "first player", after: ever ? " on this board" : ` ${range.when}` } : { before: "out of ", strong: who, after: ` ${where}` },
    pill: parts.length ? parts.join(" · ") : null,
    tier,
    crowd: crowd && p.kind === "today",
    spoken: `${ordinal(rank)} place out of ${who} ${where}.`,
  };
}

/** How a run changed your standing, in one line, or null when there is nothing to say. */
export function effectLine(p: BoardPlacement): { text: string; up: number } | null {
  const r = p.run;
  if (!r || r.status !== "counted" || r.previousBest === null) return null;
  if (r.score <= r.previousBest) return { text: `This run: ${n(r.score)}. Your best, ${n(r.previousBest)}, still holds your place`, up: 0 };
  const up = Math.max(0, (r.previousRank ?? p.rank) - p.rank);
  return { text: up > 0 ? `${up === 1 ? "1 place" : `${n(up)} places`} up from your last best` : `New best, ${n(r.score - r.previousBest)} more than before`, up };
}

/** Where a score sits along the curve, 0 (left) to 1 (right). */
export function needleAt(d: Distribution, score: number): number {
  if (d.hi <= d.lo) return 0.5;
  return Math.max(0, Math.min(1, (score - d.lo) / (d.hi - d.lo)));
}

/** The bucket a score falls in. */
export function bucketOf(d: Distribution, score: number): number {
  return Math.min(d.counts.length - 1, Math.max(0, Math.floor(needleAt(d, score) * d.counts.length)));
}

/** "5 pts behind 11th", from the rows around you. Null when you lead or the row above is unknown. */
export function gapAbove(near: readonly Neighbour[] | undefined, score: number): { points: number; rank: number } | null {
  if (!near) return null;
  const me = near.findIndex((r) => r.you);
  if (me <= 0) return null;
  // Rows are best first; walk up past anyone level with you.
  for (let i = me - 1; i >= 0; i--) {
    const r = near[i]!;
    if (r.score > score) return { points: r.score - score, rank: r.rank };
  }
  return null;
}

/** The rows nearest you, `around` on each side, for a short board. All of them when folding would hide a single row. */
export function foldRows(rows: readonly Neighbour[], around = 2): readonly Neighbour[] {
  const me = rows.findIndex((r) => r.you);
  if (me < 0) return rows;
  const near = rows.slice(Math.max(0, me - around), me + around + 1);
  return rows.length - near.length > 1 ? near : rows;
}

/** How far off the next place may be, as a share of your own score, for the button to bring it up. */
const WITHIN_REACH = 0.25;

/** "66 points to 2nd place", for the Play again button. Null unless the next place is close enough to be a dare. */
export function nextPlaceLine(p: Placement | null, score: number): string | null {
  if (p?.kind !== "today") return null;
  const mine = p.score ?? score;
  const gap = gapAbove(p.near, mine);
  if (!gap || gap.points > mine * WITHIN_REACH) return null;
  return `${n(gap.points)} ${gap.points === 1 ? "point" : "points"} to ${ordinal(gap.rank)} place`;
}

/** A friend's score in the same daily game, for the curve and the line under it. */
export interface FriendMark {
  id: string;
  name: string;
  score: number;
  /** They scored more than you. */
  ahead: boolean;
}

/**
 * Friends (added by friend code) who played this game on this puzzle, best first. Only real scores
 * from their codes: a friend who hasn't played, or whose code is older than the puzzle, is left out.
 */
export function friendMarks(friends: readonly { id: string; name: string; days: Record<number, Record<string, number>> }[], puzzle: number, gameId: string, myScore: number, max = 6): FriendMark[] {
  const out: FriendMark[] = [];
  for (const f of friends) {
    const v = f.days[puzzle]?.[gameId];
    if (typeof v === "number" && Number.isFinite(v)) out.push({ id: f.id, name: f.name, score: v, ahead: v > myScore });
  }
  return out.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)).slice(0, max);
}

/** "You beat Mira and Oskar" / "Mira beat you" / "You beat 2 of 3 friends": one honest line. */
export function friendsLine(marks: readonly FriendMark[]): string | null {
  if (marks.length === 0) return null;
  const behind = marks.filter((m) => !m.ahead);
  if (marks.length === 1) return marks[0]!.ahead ? `${marks[0]!.name} is ahead of you` : `You're ahead of ${marks[0]!.name}`;
  if (behind.length === marks.length) return `You're ahead of all ${marks.length} friends`;
  if (behind.length === 0) return `All ${marks.length} friends are ahead of you`;
  return `You're ahead of ${behind.length} of ${marks.length} friends`;
}
