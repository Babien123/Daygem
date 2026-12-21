/**
 * "Most played" and "Trending" ordering. The server counts how many player-days each game had over
 * the last 30 days, plus a trend score where recent days weigh more (/api/popular,
 * src/server/popular.ts); these helpers turn that into an order. With no counts (local mode, the
 * claude.ai preview, a fresh site) every game ties and keeps its catalog order.
 */
export type PlayCounts = Readonly<Record<string, number>>;

export const NO_COUNTS: PlayCounts = Object.freeze({});

/** Players' stars per game: average (1 to 5) and how many rated it. */
export type GameRatings = Readonly<Record<string, { avg: number; n: number }>>;
export const NO_RATINGS: GameRatings = Object.freeze({});

export interface PlayStats {
  /** Player-days over the last 30 days: the order inside a category or the New list. */
  counts: PlayCounts;
  /** Recent days weigh more: the Trending list. */
  trend: PlayCounts;
  /** Star ratings from the results screen. */
  ratings: GameRatings;
}

export const NO_STATS: PlayStats = Object.freeze({ counts: NO_COUNTS, trend: NO_COUNTS, ratings: NO_RATINGS });

/** A game's average is shown on its card ("★ 4.6") once this many players have rated it. */
export const MIN_SHOWN_RATINGS = 5;

/** The average to show on a card, or null while too few have rated the game. */
export function shownRating(r: { avg: number; n: number } | undefined): number | null {
  return r && r.n >= MIN_SHOWN_RATINGS && Number.isFinite(r.avg) ? Math.round(r.avg * 10) / 10 : null;
}

/**
 * How much the stars nudge a game's Trending score: x0.75 for a game everyone dislikes up to x1.25
 * for one everyone loves. The average is pulled towards a neutral 3.5 until a game has many ratings
 * (8 imaginary middling votes), so two early 5-star votes can't lift a game by much. Plays still
 * decide Trending; ratings only break near-ties and push clear winners or duds a little.
 */
export const RATING_PRIOR = { avg: 3.5, n: 8 };
export function ratingBoost(r: { avg: number; n: number } | undefined): number {
  if (!r || !(r.n > 0) || !Number.isFinite(r.avg)) return 1;
  const smoothed = (r.avg * r.n + RATING_PRIOR.avg * RATING_PRIOR.n) / (r.n + RATING_PRIOR.n);
  return 1 + Math.max(-0.25, Math.min(0.25, (smoothed - RATING_PRIOR.avg) / 6));
}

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
 * scores), nudged by players' star ratings. While too few games have been
 * played to fill it, the editors' picks (then the rest of the library) fill the remaining places, so
 * it is never a short or empty list.
 */
export function trendingGames<T extends { id: string }>(games: readonly T[], trend: PlayCounts, picks: readonly string[] = [], size = TRENDING_SIZE, ratings: GameRatings = NO_RATINGS): T[] {
  // Players' stars nudge the trend score (see ratingBoost).
  const counts: Record<string, number> = {};
  for (const [id, n] of Object.entries(trend)) counts[id] = n * ratingBoost(ratings[id]);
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
