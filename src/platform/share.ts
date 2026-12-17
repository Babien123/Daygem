import { SITE } from "./config";
import type { RoundOutcome } from "./types";

/** Spoiler-free result text: one square per round, by quality. */
/** Most squares a share line shows. Longer games (Clash, Quickfire…) are averaged into this many. */
export const SHARE_SQUARES = 15;

/** Rounds squeezed into at most `max` buckets by average quality, so a 120-round game still shares as one tidy line. */
export function compactRounds(rounds: readonly RoundOutcome[], max = SHARE_SQUARES): RoundOutcome[] {
  if (rounds.length <= max) return [...rounds];
  return Array.from({ length: max }, (_, i) => {
    const part = rounds.slice(Math.floor((i * rounds.length) / max), Math.floor(((i + 1) * rounds.length) / max));
    return { quality: part.reduce((t, r) => t + r.quality, 0) / part.length, points: part.reduce((t, r) => t + r.points, 0) };
  });
}

export function sharePattern(rounds: readonly RoundOutcome[]): string {
  return compactRounds(rounds)
    .map((r) => (r.quality >= 0.8 ? "🟪" : r.quality >= 0.4 ? "🟦" : r.quality > 0 ? "⬜" : "⬛"))
    .join("");
}

export const fmt = (n: number) => n.toLocaleString("en-US");

/** The closing line of a share: a challenge, plus a link when there is one. */
export const hookLine = (link: string | null, hook = "Can you beat me?") => (link ? `${hook} ${link}` : hook);

export function shareText(opts: { gameTitle: string; puzzle?: number; score: number; rounds: readonly RoundOutcome[]; ghost?: { name: string; score: number }; vs?: string | null; link?: string | null }) {
  const head = opts.puzzle ? `${SITE.name} No. ${opts.puzzle} · ${opts.gameTitle}` : `${SITE.name} · ${opts.gameTitle}`;
  const duel = opts.ghost ? `\n👻 ${opts.score > opts.ghost.score ? "Beat" : "Lost to"} ${opts.ghost.name} (${fmt(opts.ghost.score)})` : "";
  const vs = opts.vs ? `\n📈 ${opts.vs}` : "";
  return `${head}\n${sharePattern(opts.rounds)}  ${fmt(opts.score)} pts${duel}${vs}\n${hookLine(opts.link ?? null)}`;
}

export interface SetLine {
  title: string;
  rounds: readonly RoundOutcome[] | null;
  score: number | null;
}

/** The whole Daily Set in one message, Wordle style. */
export function setShareText(opts: { puzzle: number; lines: readonly SetLine[]; streak: number; theme?: string | null; vs?: string | null; link?: string | null }) {
  const done = opts.lines.filter((l) => l.score !== null);
  const head = `${SITE.name} No. ${opts.puzzle}${opts.theme ? ` · ${opts.theme} day` : ""} · ${done.length}/${opts.lines.length}`;
  const width = Math.max(...opts.lines.map((l) => l.title.length));
  const rows = opts.lines.map((l) => `${l.title.padEnd(width)}  ${l.rounds ? sharePattern(l.rounds) : "not played"}${l.score !== null ? `  ${fmt(l.score)}` : ""}`);
  const total = done.reduce((t, l) => t + (l.score ?? 0), 0);
  const tail = `Total ${fmt(total)}${opts.streak > 1 ? ` · 🔥 ${opts.streak}-day streak` : ""}`;
  return [head, ...rows, tail, ...(opts.vs ? [`📈 ${opts.vs}`] : []), hookLine(opts.link ?? null)].join("\n");
}
