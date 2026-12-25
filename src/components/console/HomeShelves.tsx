"use client";

import Link from "next/link";
import { GameCard } from "@/components/platform/GameCard";
import { CategoryGlyph } from "@/components/ui/CategoryGlyph";
import { HOME_PICKS, LIVE_GAMES } from "@/games/registry";
import { CATEGORIES } from "@/platform/categories";
import { dateKeyOf } from "@/platform/daily";
import { newGameIds } from "@/platform/new-games";
import { usePlayStats } from "@/platform/popularity-store";
import { sortByPlays, trendingGames } from "@/platform/popularity";
import type { CatalogGame } from "@/platform/types";
import s from "./HomeShelves.module.css";

const PER_SHELF = 12;

/**
 * Under the home screen's first view: the library as sideways shelves, so scrolling down finds a game
 * without opening Games. What's trending, what's new, then one shelf per category (most played first).
 */
export function HomeShelves() {
  const { counts, trend, ratings } = usePlayStats();
  const fresh = newGameIds(dateKeyOf(new Date()));
  const trending = trendingGames(LIVE_GAMES, trend, HOME_PICKS, PER_SHELF, ratings);
  const newest = sortByPlays(LIVE_GAMES.filter((g) => fresh.has(g.id)), counts).slice(0, PER_SHELF);
  return (
    <div className={s.shelves} data-testid="home-shelves">
      <Shelf title="Trending" note="This month" games={trending} more="/explore?category=trending" />
      {newest.length > 0 && <Shelf title="New" games={newest} more="/explore?category=new" />}
      {CATEGORIES.map((c) => {
        const all = LIVE_GAMES.filter((g) => g.category === c.id);
        if (all.length === 0) return null;
        return <Shelf key={c.id} title={c.label} glyph={<CategoryGlyph category={c.id} size={20} />} note={`${all.length} games`} games={sortByPlays(all, counts).slice(0, PER_SHELF)} more={`/explore?category=${c.id}`} />;
      })}
      <Link href="/explore" className={s.allGames}>
        All {LIVE_GAMES.length} games
      </Link>
    </div>
  );
}

function Shelf({ title, glyph, note, games, more }: { title: string; glyph?: React.ReactNode; note?: string; games: readonly CatalogGame[]; more: string }) {
  return (
    <section className={s.shelf} aria-label={title}>
      <div className={s.head}>
        {glyph}
        <h2>{title}</h2>
        {note && <span>{note}</span>}
        <Link href={more}>See all</Link>
      </div>
      <div className={s.row}>
        {games.map((g) => (
          <GameCard key={g.id} game={g} />
        ))}
      </div>
    </section>
  );
}
