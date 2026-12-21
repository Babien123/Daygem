"use client";

import { CategoryGlyph } from "@/components/ui/CategoryGlyph";
import { GameArt } from "@/components/platform/GameArt";
import { GameCard } from "@/components/platform/GameCard";
import { StarPill } from "@/components/rating/StarPill";
import { NewBadge } from "@/components/platform/NewBadge";
import { CATALOG, HOME_PICKS } from "@/games/registry";
import Link from "next/link";
import { CATEGORIES, categoryById, categoryHref } from "@/platform/categories";
import { CategoryChips } from "@/components/platform/CategoryChips";
import { dateKeyOf } from "@/platform/daily";
import { useFavorites } from "@/platform/favorites";
import { useResults } from "@/platform/hooks";
import { newGameIds } from "@/platform/new-games";
import { sortByPlays, trendingGames } from "@/platform/popularity";
import { usePlayStats } from "@/platform/popularity-store";
import { useRemoteRecent } from "@/platform/library-sync";
import { recentlyPlayed } from "@/platform/recent";
import type { CatalogGame, CategoryId, PlayableGame } from "@/platform/types";
import s from "@/app/explore/explore.module.css";

/** How many cards a desktop row (Continue playing, Favorites, Trending) shows. */
const ROW = 4;

/**
 * The library. `category` is a category id or one of the lists: "new" (recently launched),
 * "trending" (most played right now) or "favorites" (hearted on this device). Every list is most
 * played first; games nobody has played yet keep the library order.
 */
export function ExploreView({ category }: { category?: string }) {
  const active = CATEGORIES.find((c) => c.id === category)?.id as CategoryId | undefined;
  const { counts, trend, ratings } = usePlayStats();
  const favIds = useFavorites();
  const results = useResults();
  const remoteRecent = useRemoteRecent();
  const fresh = category === "new" ? newGameIds(dateKeyOf(new Date())) : null;
  const list = category === "trending" || category === "favorites" ? category : null;

  const liveAll = CATALOG.filter((g) => g.status === "live");
  const byId = new Map(liveAll.map((g) => [g.id, g]));
  const pick = (ids: readonly string[]) => ids.map((id) => byId.get(id)).filter((g): g is PlayableGame => !!g);
  const trending = trendingGames(liveAll, trend, HOME_PICKS, undefined, ratings);
  const favorites = pick(favIds);
  // This device's results plus what the account played on other devices.
  const recent = pick(recentlyPlayed([...results, ...remoteRecent.map((r) => ({ gameId: r.gameId, finishedAt: r.at }))]));

  const games =
    list === "trending"
      ? trending
      : list === "favorites"
        ? favorites
        : sortByPlays(active ? CATALOG.filter((g) => g.category === active) : fresh ? CATALOG.filter((g) => fresh.has(g.id)) : CATALOG, counts);
  const live = games.filter((g) => g.status === "live");
  const upcoming = games.filter((g) => g.status !== "live");
  const filtered = !!(active || fresh || list);

  const empty = fresh
    ? "No new games right now. Check back soon."
    : list === "favorites"
      ? "No favorites yet. Tap the heart on any game to keep it here."
      : "No games in this category yet. It is on the roadmap.";

  return (
    <div className="page">
      <header className={s.head}>
        <div className="eyebrow">Library</div>
        <h1 className={s.title}>Explore</h1>
        <p className={s.lead}>Play any game, any time. Every one has its own leaderboard. Daily challenges are drawn from this library.</p>
      </header>

      <div className={s.filters}>
        <CategoryChips active={active} newActive={!!fresh} listActive={list ?? undefined} favoriteCount={favorites.length} />
      </div>
      {fresh && (
        <p className={s.catLead} data-testid="explore-new-lead">
          Recently added games, most played first. The New badge goes away once you&apos;ve played one.
        </p>
      )}
      {list === "trending" && (
        <p className={s.catLead} data-testid="explore-trending-lead">
          What everyone is playing right now: the most played games this month, with the last few days counting most.
        </p>
      )}
      {list === "favorites" && favorites.length > 0 && (
        <p className={s.catLead} data-testid="explore-favorites-lead">
          Games you&apos;ve hearted, newest first. They&apos;re kept on this device.
        </p>
      )}
      {active && (
        <p className={s.catLead}>
          <CategoryGlyph category={active} size={18} /> {categoryById(active).description}{" "}
          <Link href={categoryHref(active)} className={s.catLink}>
            Open the {categoryById(active).label} page →
          </Link>
        </p>
      )}

      {games.length === 0 && <p className={s.empty}>{empty}</p>}

      {/* Phones, all categories: one swipeable shelf per list and category instead of a long column. */}
      {!filtered && (
        <div className={s.shelves}>
          {recent.length > 0 && (
            <section className={s.shelf} aria-label="Continue playing" data-testid="explore-recent">
              <div className={s.shelfHead}>
                <b>Continue playing</b>
              </div>
              <div className={s.shelfRow}>
                {recent.map((g) => (
                  <Tile key={g.id} game={g} />
                ))}
              </div>
            </section>
          )}
          {favorites.length > 0 && (
            <section className={s.shelf} aria-label="Favorites" data-testid="explore-favorites">
              <Link href="/explore?category=favorites" className={s.shelfHead}>
                <b>Favorites</b>
                <span className="num">{favorites.length}</span>
                <span aria-hidden className={s.shelfMore}>→</span>
              </Link>
              <div className={s.shelfRow}>
                {favorites.map((g) => (
                  <Tile key={g.id} game={g} />
                ))}
              </div>
            </section>
          )}
          {/* What's hot, on bigger cards. */}
          <section className={`${s.shelf} ${s.top}`} aria-label="Trending" data-testid="explore-trending">
            <Link href="/explore?category=trending" className={s.shelfHead}>
              <b>Trending</b>
              <span>This month</span>
              <span aria-hidden className={s.shelfMore}>→</span>
            </Link>
            <div className={s.shelfRow}>
              {trending.slice(0, 8).map((g) => (
                <Tile key={g.id} game={g} label />
              ))}
            </div>
          </section>
          {CATEGORIES.map((c) => {
            const inCat = live.filter((g) => g.category === c.id);
            if (!inCat.length) return null;
            return (
              <section key={c.id} className={s.shelf} style={{ ["--c" as string]: `var(--cat-${c.id})` }} aria-label={c.label}>
                <Link href={categoryHref(c.id)} className={s.shelfHead}>
                  <CategoryGlyph category={c.id} size={18} />
                  <b>{c.label}</b>
                  <span className="num">{inCat.length}</span>
                  <span aria-hidden className={s.shelfMore}>→</span>
                </Link>
                <div className={s.shelfRow}>
                  {inCat.map((g) => (
                    <Tile key={g.id} game={g} badge />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Desktop, all categories: short rows of your games and what's trending above the full library. */}
      {!filtered && (
        <>
          {recent.length > 0 && <Row title="Continue playing" games={recent.slice(0, ROW)} testId="explore-recent-row" />}
          {favorites.length > 0 && <Row title="Favorites" games={favorites.slice(0, ROW)} more={favorites.length > ROW ? { href: "/explore?category=favorites", label: `All ${favorites.length}` } : undefined} testId="explore-favorites-row" />}
          <Row title="Trending" games={trending.slice(0, ROW)} more={{ href: "/explore?category=trending", label: "See all" }} testId="explore-trending-row" />
        </>
      )}

      {live.length > 0 && (
        <section className={`${s.group} ${filtered ? "" : s.wide}`}>
          <h2 className={s.groupTitle}>{filtered ? "Play now" : "All games"}</h2>
          <div className={s.grid}>
            {live.map((g) => (
              <GameCard key={g.id} game={g} showBest />
            ))}
          </div>
        </section>
      )}

      {upcoming.length > 0 && (
        <section className={s.group}>
          <h2 className={s.groupTitle}>In development</h2>
          <div className={s.grid}>
            {upcoming.map((g) => (
              <GameCard key={g.id} game={g} showBest />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/** A phone shelf tile. `label` adds the category over the art (mixed lists); `badge` the New badge. */
function Tile({ game: g, label = false, badge = false }: { game: CatalogGame; label?: boolean; badge?: boolean }) {
  return (
    <Link href={`/play/${g.id}?mode=practice`} className={s.tile} style={label ? { ["--c" as string]: `var(--cat-${g.category})` } : undefined}>
      {badge && <NewBadge gameId={g.id} placement="tile" />}
      <span className={s.tileArt}>
        <GameArt id={g.id} category={g.category} Cover={g.status === "live" ? g.Cover : undefined} bare />
        {label && <span className={s.tileCat}>{categoryById(g.category).label}</span>}
      </span>
      <b className={s.tileName}>
        <span>{g.title}</span>
        {g.status === "live" && <StarPill gameId={g.id} />}
      </b>
      <small>{g.tagline}</small>
    </Link>
  );
}

/** A desktop row of up to four game cards with an optional "see all" link. */
function Row({ title, games, more, testId }: { title: string; games: CatalogGame[]; more?: { href: string; label: string }; testId: string }) {
  return (
    <section className={`${s.group} ${s.wide}`} data-testid={testId}>
      <div className={s.rowHead}>
        <h2 className={s.groupTitle}>{title}</h2>
        {more && (
          <Link href={more.href} className={s.catLink}>
            {more.label} →
          </Link>
        )}
      </div>
      <div className={s.grid}>
        {games.map((g) => (
          <GameCard key={g.id} game={g} showBest />
        ))}
      </div>
    </section>
  );
}
