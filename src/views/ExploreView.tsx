"use client";

import Link from "next/link";
import { useState } from "react";
import { useAmbientLight } from "@/components/console/ambient";
import { CIcon } from "@/components/console/icons";
import { CategoryChips } from "@/components/platform/CategoryChips";
import { GameCard } from "@/components/platform/GameCard";
import { useInPane } from "@/components/swipe/pager-store";
import { CATALOG, HOME_PICKS } from "@/games/registry";
import { CATEGORIES, categoryById, categoryHref } from "@/platform/categories";
import { dateKeyOf } from "@/platform/daily";
import { useFavorites } from "@/platform/favorites";
import { useResults } from "@/platform/hooks";
import { useRemoteRecent } from "@/platform/library-sync";
import { newGameIds } from "@/platform/new-games";
import { sortByPlays, trendingGames } from "@/platform/popularity";
import { usePlayStats } from "@/platform/popularity-store";
import { recentlyPlayed } from "@/platform/recent";
import type { CatalogGame, CategoryId, PlayableGame } from "@/platform/types";
import s from "./ExploreView.module.css";

/** Being swiped in, the page only shows its first screen: no need to draw two hundred covers for that. */
const PANE_CARDS = 15;

/**
 * Games: the whole library as a wall of posters. `category` is a category id or one of the lists:
 * "new" (recently launched), "recent" (what you played last) or "favorites" (hearted). With none it is
 * Trending: every game, most popular first. Category lists are most played first. Typing in the search box
 * narrows the wall by name, category or description.
 */
export function ExploreView({ category }: { category?: string }) {
  const active = CATEGORIES.find((c) => c.id === category)?.id as CategoryId | undefined;
  const { counts, trend, ratings } = usePlayStats();
  const favIds = useFavorites();
  const results = useResults();
  const remoteRecent = useRemoteRecent();
  const inPane = useInPane();
  const [query, setQuery] = useState("");
  const fresh = category === "new" ? newGameIds(dateKeyOf(new Date())) : null;
  // No category chosen means Trending: every game, most popular first. There is no separate "All".
  const list = category === "favorites" || category === "recent" ? category : !active && !fresh ? "trending" : null;

  const liveAll = CATALOG.filter((g) => g.status === "live");
  const byId = new Map(liveAll.map((g) => [g.id, g]));
  const pick = (ids: readonly string[]) => ids.map((id) => byId.get(id)).filter((g): g is PlayableGame => !!g);
  const trending = trendingGames(liveAll, trend, HOME_PICKS, liveAll.length, ratings);
  const favorites = pick(favIds);
  // This device's results plus what the account played on other devices.
  const recent = pick(recentlyPlayed([...results, ...remoteRecent.map((r) => ({ gameId: r.gameId, finishedAt: r.at }))], 60));

  const q = query.trim().toLowerCase();
  // The room takes the chosen category's colour. Trending and search keep the site's own light.
  useAmbientLight(q ? null : (active ?? (list === "trending" ? null : list)));
  const matches = (g: CatalogGame) => g.title.toLowerCase().includes(q) || categoryById(g.category).label.toLowerCase().includes(q) || g.tagline.toLowerCase().includes(q);
  const games = q
    ? // A name that matches comes before a category or description that does.
      [...sortByPlays(CATALOG.filter((g) => g.title.toLowerCase().includes(q)), counts), ...sortByPlays(CATALOG.filter((g) => matches(g) && !g.title.toLowerCase().includes(q)), counts)]
    : list === "trending"
      ? [...trending, ...CATALOG.filter((g) => g.status !== "live")]
      : list === "favorites"
        ? favorites
        : list === "recent"
          ? recent
          : sortByPlays(active ? CATALOG.filter((g) => g.category === active) : CATALOG.filter((g) => fresh!.has(g.id)), counts);
  const live = games.filter((g) => g.status === "live");
  const upcoming = games.filter((g) => g.status !== "live");

  const empty = q
    ? `No game matches "${query.trim()}".`
    : fresh
      ? "No new games right now. Check back soon."
      : list === "favorites"
        ? "No favorites yet. Tap the heart on any game to keep it here."
        : list === "recent"
          ? "Nothing played yet. The games you play will wait for you here."
        : "No games in this category yet. It is on the roadmap.";

  return (
    <div className={s.page}>
      <header className={s.head}>
        <h1 className={s.title}>Games</h1>
        <span className={s.count}>{liveAll.length} to play</span>
        <label className={s.search}>
          <CIcon name="search" size={20} />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${liveAll.length} games`} aria-label="Search games" data-testid="games-search" enterKeyHint="search" />
        </label>
      </header>

      <div className={s.filters}>
        <CategoryChips active={q ? undefined : active} newActive={!q && !!fresh} listActive={q ? undefined : (list ?? undefined)} favoriteCount={favorites.length} recentCount={recent.length} />
      </div>

      {!q && fresh && (
        <p className={s.lead} data-testid="explore-new-lead">
          Recently added games, most played first.
        </p>
      )}
      {!q && list === "favorites" && favorites.length > 0 && (
        <p className={s.lead} data-testid="explore-favorites-lead">
          Games you&apos;ve hearted, newest first.
        </p>
      )}
      {!q && active && (
        <p className={s.lead}>
          {categoryById(active).description} <Link href={categoryHref(active)}>About {categoryById(active).label}</Link>
        </p>
      )}

      {games.length === 0 && <p className={s.empty}>{empty}</p>}

      {live.length > 0 && (
        <>
          <h2 className={s.wallHead}>{q ? `${live.length} found` : list === "trending" ? "Trending" : list === "recent" ? "Recently played" : list === "favorites" ? "Favorites" : "Play now"}</h2>
          <div className={s.wall} data-testid="games-wall">
            {(inPane ? live.slice(0, PANE_CARDS) : live).map((g, i) => (
              <GameCard key={g.id} game={g} showBest eager={i < 6} />
            ))}
          </div>
        </>
      )}

      {upcoming.length > 0 && (
        <>
          <h2 className={s.wallHead}>In development</h2>
          <div className={s.wall}>
            {upcoming.map((g) => (
              <GameCard key={g.id} game={g} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
