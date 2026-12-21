import { SITE, shareLink } from "./config";
import { cleanName, isBlockedName } from "./names";
import { fromBase64Url, toBase64Url } from "./player";
import { fmt } from "./share";
import type { Timeline } from "./timeline";

/**
 * "Challenge a friend": a link that carries your run on one daily puzzle (name, score and pace).
 * Whoever opens it races your run on that same puzzle:
 *   - today's puzzle, not played yet  → it is their daily (counts), with your run racing alongside
 *   - already played it, or older     → a duel on that puzzle (never counts)
 * No accounts needed: everything is in the link. Scores in a link can be edited by hand, so a
 * challenge never touches a leaderboard: it only decides who "won" on the two players' screens.
 */
export interface Challenge {
  gameId: string;
  puzzle: number;
  name: string;
  score: number;
  /** The challenger's run over time, so their ghost keeps their real pace. */
  timeline?: Timeline;
}

const PREFIX = "C1";
/** Points of pace kept in a link: enough for a believable ghost, short enough for a chat message. */
const MAX_POINTS = 16;

/** Thin a run to at most `max` points, always keeping the first and last. */
function thin(tl: Timeline, max = MAX_POINTS): Timeline {
  if (tl.length <= max) return tl;
  return Array.from({ length: max }, (_, i) => tl[Math.round((i * (tl.length - 1)) / (max - 1))]!);
}

export function encodeChallenge(c: Challenge): string {
  // Times in tenths of a second, flattened: [t0, v0, t1, v1, ...].
  const t = c.timeline && c.timeline.length > 1 ? thin(c.timeline).flatMap(([ms, v]) => [Math.round(ms / 100), Math.round(v)]) : undefined;
  const body = JSON.stringify({ g: c.gameId, p: c.puzzle, n: c.name, s: Math.round(c.score), ...(t ? { t } : {}) });
  return PREFIX + toBase64Url(body);
}

export function decodeChallenge(code: string | null | undefined): Challenge | null {
  if (!code || !code.startsWith(PREFIX) || code.length > 1200) return null;
  try {
    const o = JSON.parse(fromBase64Url(code.slice(PREFIX.length))) as { g?: unknown; p?: unknown; n?: unknown; s?: unknown; t?: unknown };
    if (typeof o.g !== "string" || !/^[a-z0-9-]{1,32}$/.test(o.g)) return null;
    if (typeof o.p !== "number" || !Number.isInteger(o.p) || o.p < 1) return null;
    if (typeof o.s !== "number" || !Number.isFinite(o.s) || o.s < 0 || o.s > 10_000_000) return null;
    const raw = typeof o.n === "string" ? cleanName(o.n) : "";
    const name = raw && !isBlockedName(raw) ? raw : "A friend";
    let timeline: Timeline | undefined;
    if (Array.isArray(o.t) && o.t.length >= 4 && o.t.length % 2 === 0 && o.t.length <= MAX_POINTS * 2 && o.t.every((x) => typeof x === "number" && Number.isFinite(x) && x >= 0)) {
      const pts: Timeline = [];
      for (let i = 0; i < o.t.length; i += 2) pts.push([(o.t[i] as number) * 100, o.t[i + 1] as number]);
      // Must run forward in time; the last point is the final score.
      if (pts.every((p, i) => i === 0 || p[0] >= pts[i - 1]![0])) {
        pts[pts.length - 1]![1] = Math.round(o.s);
        timeline = pts;
      }
    }
    return { gameId: o.g, puzzle: o.p, name, score: Math.round(o.s), ...(timeline ? { timeline } : {}) };
  } catch {
    return null;
  }
}

/** Path of a challenge link (the game page reads ?c=). */
export const challengePath = (c: Challenge) => `/play/${c.gameId}?c=${encodeChallenge(c)}`;

/** The link to send, or null where there is no real web address to point at (e.g. the preview). */
export const challengeLink = (c: Challenge) => shareLink(challengePath(c));

/** How a challenge plays for the person who opened it. */
export type ChallengePlay = "daily" | "duel" | "later" | "wrong-game";

export function challengePlay(c: Challenge, gameId: string, today: number, playedToday: boolean, inSet: (puzzle: number) => boolean): ChallengePlay {
  if (c.gameId !== gameId || !inSet(c.puzzle)) return "wrong-game";
  if (c.puzzle > today) return "later";
  if (c.puzzle === today && !playedToday) return "daily";
  return "duel";
}

/**
 * The message that goes with the link. `to` is a friend's name when sent from their marker;
 * `theirs` is that friend's score on the same puzzle, when known.
 */
export function challengeText(opts: { gameTitle: string; puzzle: number; score: number; to?: string | null; theirs?: number | null; link: string | null }): string {
  const { gameTitle, puzzle, score, to, theirs, link } = opts;
  const where = `${gameTitle} (${SITE.name} No. ${puzzle})`;
  let head: string;
  if (to && typeof theirs === "number") {
    head =
      theirs > score
        ? `${to}, you beat me on ${where}: ${fmt(theirs)} to my ${fmt(score)}. Rematch on the same puzzle?`
        : theirs === score
          ? `${to}, we tied on ${where} at ${fmt(score)}. Decider on the same puzzle?`
          : `${to}, I beat you on ${where}: ${fmt(score)} to your ${fmt(theirs)}. Think you can take my run?`;
  } else if (to) head = `${to}, I scored ${fmt(score)} on ${where}. Can you beat me?`;
  else head = `I scored ${fmt(score)} on ${where}. Can you beat me?`;
  return link ? `${head}\n⚔️ Race my run: ${link}` : head;
}
