"use client";

import Link from "next/link";
import { useMemo } from "react";
import { GameArt } from "@/components/platform/GameArt";
import { GameCard } from "@/components/platform/GameCard";
import { usePhone } from "@/components/mobile/usePhone";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { gameById } from "@/games/registry";
import { categoryById } from "@/platform/categories";
import { dateKeyOf } from "@/platform/daily";
import { useHydrated, useResults } from "@/platform/hooks";
import { useDaily } from "@/platform/useDaily";
import { newShelf, type ShelfGame } from "@/platform/new-games";
import type { CatalogGame } from "@/platform/types";
import s from "./NewShelf.module.css";

/** How many game tiles the phone shelf shows before its "See all" tile. */
const PHONE_TILES = 10;
/** One row of cards on the desktop home. */
const DESK_CARDS = 4;

const liveGame = (id: string): (ShelfGame & { game: CatalogGame }) | undefined => {
  const g = gameById(id);
  return g && g.status === "live" ? { id: g.id, category: g.category, game: g } : undefined;
};

function useShelf() {
  const hydrated = useHydrated();
  const results = useResults();
  const daily = useDaily();
  // Today's set is already on screen above.
  const skipKey = daily ? daily.slots.flatMap((x) => (x.game ? [x.game.id] : [])).join(",") : "";
  return useMemo(() => {
    if (!hydrated) return null;
    const played = new Set(results.map((r) => r.gameId));
    const shelf = newShelf(dateKeyOf(new Date()), liveGame, played, new Set(skipKey ? skipKey.split(",") : []));
    return shelf.total ? shelf : null;
  }, [hydrated, results, skipKey]);
}

/**
 * "New games" on the home page: recently launched games (new-games.ts), untried first, so a returning
 * player sees what's been added without digging through Explore. Picks up new batches by itself and
 * disappears when no batch is current. Today's set is left out: it's already on screen.
 */
export function NewShelf({ variant }: { variant: "phone" | "desk" }) {
  const shelf = useShelf();
  const phone = usePhone();
  if (!shelf || (variant === "desk" && phone)) return null;
  const { untried, tried, total, triedCount } = shelf;

  if (variant === "desk") {
    // Desktop: a quiet single row under the library, only while there's something left to try.
    if (!untried.length) return null;
    const cards = untried.slice(0, DESK_CARDS).map((g) => gameById(g.id)!);
    return (
      <section data-testid="new-shelf" aria-label="New games">
        <SectionHeader eyebrow={`Just added · ${untried.length} you haven't tried`} title="New games" link={{ href: "/explore?category=new", label: `All ${total} new` }} />
        <div className={s.deskGrid}>
          {cards.map((g) => (
            <GameCard key={g.id} game={g} />
          ))}
        </div>
      </section>
    );
  }

  // Phone: untried first, then a few you've played, then a tile to see them all.
  const tiles = [...untried, ...tried].slice(0, PHONE_TILES);
  const playedIds = new Set(tried.map((g) => g.id));
  const pct = Math.round((triedCount / total) * 100);
  const allTried = triedCount === total;

  return (
    <section className={s.phone} data-testid="new-shelf" aria-labelledby="new-heading">
      <Link href="/explore?category=new" className={s.head}>
        <span className={s.headText}>
          <span className={s.eyebrow}>Just added</span>
          <h2 id="new-heading">New games</h2>
        </span>
        <span className={s.headMore}>
          All <span className="num">{total}</span> <span aria-hidden>→</span>
        </span>
      </Link>

      <div className={s.progress} data-testid="new-progress">
        <span className={s.bar} aria-hidden>
          <i style={{ width: `${Math.max(pct, triedCount ? 3 : 0)}%` }} />
        </span>
        <span className={s.progressText}>
          {allTried ? (
            <>You&apos;ve tried every new game.</>
          ) : (
            <>
              <b className="num">{triedCount}</b> of <span className="num">{total}</span> tried
            </>
          )}
        </span>
      </div>

      <div className={s.row}>
        {tiles.map((t) => {
          const g = gameById(t.id)!;
          const played = playedIds.has(t.id);
          return (
            <Link
              key={g.id}
              href={`/play/${g.id}?mode=practice`}
              className={s.tile}
              style={{ ["--c" as string]: `var(--cat-${g.category})` }}
              data-played={played || undefined}
              data-testid={`new-tile-${g.id}`}
            >
              <span className={s.art}>
                <GameArt id={g.id} category={g.category} Cover={g.status === "live" ? g.Cover : undefined} bare />
                {played ? (
                  <span className={s.played}>
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                    Played
                  </span>
                ) : (
                  <span className={s.new}>New</span>
                )}
              </span>
              <span className={s.cat}>{categoryById(g.category).label}</span>
              <b>{g.title}</b>
              <small>{g.tagline}</small>
            </Link>
          );
        })}
        <Link href="/explore?category=new" className={s.all} data-testid="new-all">
          <span className={s.allArt}>
            <b className="num">{total}</b>
            <span>new games</span>
          </span>
          <b>See them all</b>
          <small>Sorted by category</small>
        </Link>
      </div>
    </section>
  );
}
