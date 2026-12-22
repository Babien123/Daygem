"use client";

import Link from "next/link";
import { useState } from "react";
import { CIcon } from "@/components/console/icons";
import { CategoryChips } from "@/components/platform/CategoryChips";
import { GameCard } from "@/components/platform/GameCard";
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

/**
 * Games: the whole library as a wall of posters. `category` is a category id or one of the lists:
 * "new" (recently launched), "trending" (most played right now) or "favorites" (hearted). Every list
 * is most played first; games nobody has played yet keep the library order. Typing in the search box
 * narrows the wall by name, category or description.
 */
export function ExploreView({ category }: { category?: string }) {
  const active = CATEGORIES.find((c) => c.id === category)?.id as CategoryId | undefined;
  const { counts, trend, ratings } = usePlayStats();
  const favIds = useFavorites();
  const results = useResults();
  const remoteRecent = useRemoteRecent();
  const [query, setQuery] = useState("");
  const fresh = category === "new" ? newGameIds(dateKeyOf(new Date())) : null;
  const list = category === "trending" || category === "favorites" ? category : null;

  const liveAll = CATALOG.filter((g) => g.status === "live");
  const byId = new Map(liveAll.map((g) => [g.id, g]));
  const pick = (ids: readonly string[]) => ids.map((id) => byId.get(id)).filter((g): g is PlayableGame => !!g);
  const trending = trendingGames(liveAll, trend, HOME_PICKS, undefined, ratings);
  const favorites = pick(favIds);
  // This device's results plus what the account played on other devices.
  const recent = pick(recentlyPlayed([...results, ...remoteRecent.map((r) => ({ gameId: r.gameId, finishedAt: r.at }))]));

  const q = query.trim().toLowerCase();
  const matches = (g: CatalogGame) => g.title.toLowerCase().includes(q) || categoryById(g.category).label.toLowerCase().includes(q) || g.tagline.toLowerCase().includes(q);
  const games = q
    ? // A name that matches comes before a category or description that does.
      [...sortByPlays(CATALOG.filter((g) => g.title.toLowerCase().includes(q)), counts), ...sortByPlays(CATALOG.filter((g) => matches(g) && !g.title.toLowerCase().includes(q)), counts)]
    : list === "trending"
      ? trending
      : list === "favorites"
        ? favorites
        : sortByPlays(active ? CATALOG.filter((g) => g.category === active) : fresh ? CATALOG.filter((g) => fresh.has(g.id)) : CATALOG, counts);
  const live = games.filter((g) => g.status === "live");
  const upcoming = games.filter((g) => g.status !== "live");
  const filtered = !!(active || fresh || list || q);

  const empty = q
    ? `No game matches "${query.trim()}".`
    : fresh
      ? "No new games right now. Check back soon."
      : list === "favorites"
        ? "No favorites yet. Tap the heart on any game to keep it here."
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
        <CategoryChips active={q ? undefined : active} newActive={!q && !!fresh} listActive={q ? undefined : (list ?? undefined)} favoriteCount={favorites.length} />
      </div>

      {!q && fresh && (
        <p className={s.lead} data-testid="explore-new-lead">
          Recently added games, most played first. The New badge goes away once you&apos;ve played one.
        </p>
      )}
      {!q && list === "trending" && (
        <p className={s.lead} data-testid="explore-trending-lead">
          What everyone is playing right now: the most played games this month, with the last few days counting most.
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

      {!filtered && (
        <>
          {recent.length > 0 && (
            <Shelf title="Continue playing" games={recent} testId="explore-recent" />
          )}
          {favorites.length > 0 && <Shelf title="Favorites" note={`${favorites.length}`} games={favorites} more="/explore?category=favorites" testId="explore-favorites" />}
          <Shelf title="Trending" note="This month" games={trending.slice(0, 12)} more="/explore?category=trending" testId="explore-trending" />
        </>
      )}

      {live.length > 0 && (
        <>
          <h2 className={s.wallHead}>{q ? `${live.length} found` : filtered ? "Play now" : "All games"}</h2>
          <div className={s.wall} data-testid="games-wall">
            {live.map((g, i) => (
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

/** A sideways row of posters with an optional "see all" link. */
function Shelf({ title, note, games, more, testId }: { title: string; note?: string; games: CatalogGame[]; more?: string; testId: string }) {
  return (
    <section className={s.shelf} aria-label={title} data-testid={testId}>
      <div className={s.shelfHead}>
        <b>{title}</b>
        {note && <span>{note}</span>}
        {more && <Link href={more}>See all</Link>}
      </div>
      <div className={s.row}>
        {games.map((g) => (
          <GameCard key={g.id} game={g} />
        ))}
      </div>
    </section>
  );
}
