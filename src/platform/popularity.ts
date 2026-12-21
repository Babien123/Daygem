/**
 * "Most played" and "Trending" ordering. The server counts how many player-days each game had over
 * the last 30 days, plus a trend score where recent days weigh more (/api/popular,
 * src/server/popular.ts); these helpers turn that into an order. With no counts (local mode, the
 * claude.ai preview, a fresh site) every game ties and keeps its catalog order.
 */
export type PlayCounts = Readonly<Record<string, number>>;

export const NO_COUNTS: PlayCounts = Object.freeze({});

export interface PlayStats {
  /** Player-days over the last 30 days: the order inside a category or the New list. */
  counts: PlayCounts;
  /** Recent days weigh more: the Trending list. */
  trend: PlayCounts;
}

export const NO_STATS: PlayStats = Object.freeze({ counts: NO_COUNTS, trend: NO_COUNTS });

/** Most played first. Stable: games with the same count keep the order they came in. */
export function sortByPlays<T extends { id: string }>(games: readonly T[], counts: PlayCounts): T[] {
  return games
    .map((g, i) => ({ g, i, n: counts[g.id] ?? 0 }))
    .sort((a, b) => b.n - a.n || a.i - b.i)
    .map((x) => x.g);
}

/** How many games the Trending list shows. */
export const TRENDING_SIZE = 20;

/**
 * The Trending list: what's being played most right now, across every category (pass the trend
 * scores). While too few games have been
 * played to fill it, the editors' picks (then the rest of the library) fill the remaining places, so
 * it is never a short or empty list.
 */
export function trendingGames<T extends { id: string }>(games: readonly T[], counts: PlayCounts, picks: readonly string[] = [], size = TRENDING_SIZE): T[] {
  const played = sortByPlays(
    games.filter((g) => (counts[g.id] ?? 0) > 0),
    counts,
  );
  const pickRank = (id: string) => {
    const i = picks.indexOf(id);
    return i < 0 ? picks.length : i;
  };
  const rest = games
    .filter((g) => !((counts[g.id] ?? 0) > 0))
    .map((g, i) => ({ g, i }))
    .sort((a, b) => pickRank(a.g.id) - pickRank(b.g.id) || a.i - b.i)
    .map((x) => x.g);
  return [...played, ...rest].slice(0, size);
}
