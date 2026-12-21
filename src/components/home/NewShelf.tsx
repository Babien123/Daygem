"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { AchievementBadge } from "@/components/ui/Glyphs";
import { GameArt } from "@/components/platform/GameArt";
import { GameCard } from "@/components/platform/GameCard";
import { usePhone } from "@/components/mobile/usePhone";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { gameById } from "@/games/registry";
import { categoryById } from "@/platform/categories";
import { dateKeyOf } from "@/platform/daily";
import { useHydrated, useResults } from "@/platform/hooks";
import { useDaily } from "@/platform/useDaily";
import { newProgress, newShelf, type ShelfGame } from "@/platform/new-games";
import { sortByPlays } from "@/platform/popularity";
import { usePlayStats } from "@/platform/popularity-store";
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
  const { counts } = usePlayStats();
  // Today's set is already on screen above.
  const skipKey = daily ? daily.slots.flatMap((x) => (x.game ? [x.game.id] : [])).join(",") : "";
  return useMemo(() => {
    if (!hydrated) return null;
    const played = new Set(results.map((r) => r.gameId));
    const dateKey = dateKeyOf(new Date());
    const shelf = newShelf(dateKey, liveGame, played, new Set(skipKey ? skipKey.split(",") : []));
    const { key } = newProgress(dateKey, (id) => !!liveGame(id), played);
    // Most played new games first; unplayed ones keep the daily shuffle.
    return shelf.total ? { ...shelf, untried: sortByPlays(shelf.untried, counts), tried: sortByPlays(shelf.tried, counts), key } : null;
  }, [hydrated, results, skipKey, counts]);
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
  const { untried, tried, total, triedCount, key } = shelf;
  const allTried = triedCount === total;

  if (variant === "desk") {
    // Desktop: a quiet single row under the library; once everything is tried, one line that says so.
    if (allTried) {
      return (
        <section data-testid="new-shelf" aria-label="New games">
          <SectionHeader eyebrow="Just added" title="New games" link={{ href: "/explore?category=new", label: `All ${total} new` }} />
          <Cleared total={total} batchKey={key} compact />
        </section>
      );
    }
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

      {allTried ? (
        <Cleared total={total} batchKey={key} />
      ) : (
        <div className={s.progress} data-testid="new-progress">
          <span className={s.bar} aria-hidden>
            <i style={{ width: `${Math.max(pct, triedCount ? 3 : 0)}%` }} />
          </span>
          <span className={s.progressText}>
            <b className="num">{triedCount}</b> of <span className="num">{total}</span> tried
          </span>
        </div>
      )}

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

const CLEARED_KEY = "daygem:new-cleared";

/**
 * Every new game tried: a small trophy line. The first time for a line-up of batches it lands with a
 * burst of sparks; after that it just sits there until the next batch arrives.
 */
function Cleared({ total, batchKey, compact = false }: { total: number; batchKey: string; compact?: boolean }) {
  const [bursts, burst] = useBursts(3);
  const ref = useRef<HTMLDivElement>(null);
  const [pop, setPop] = useState(false);
  useEffect(() => {
    const read = () => {
      try {
        return window.localStorage.getItem(CLEARED_KEY);
      } catch {
        return null;
      }
    };
    if (read() === batchKey) return;
    // Waits until the card is on screen (it sits below the fold on phones), and is marked only once
    // the sparks actually fly, so a quick re-mount doesn't swallow the moment.
    const el = ref.current;
    if (!el) return;
    let t = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        io.disconnect();
        t = window.setTimeout(() => {
          try {
            window.localStorage.setItem(CLEARED_KEY, batchKey);
          } catch {
            /* private mode: it may celebrate again, nothing breaks */
          }
          setPop(true);
          burst({ x: compact ? 4 : 14, y: 50, tone: "great", sparks: 14, spread: 64 });
          burst({ x: compact ? 4 : 14, y: 50, tone: "accent", sparks: 10, spread: 40 });
        }, 250);
      },
      { threshold: 0.9 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(t);
    };
  }, [batchKey, burst, compact]);

  return (
    <div ref={ref} className={s.cleared} data-compact={compact || undefined} data-pop={pop || undefined} data-testid="new-cleared">
      <span className={s.trophy}>
        <AchievementBadge glyph="sparkle" color="#ffd36e" done size={compact ? 36 : 44} />
      </span>
      <span className={s.clearedText}>
        <b>Every new game tried</b>
        <small>
          You&apos;ve played all <span className="num">{total}</span>. New ones land here first.
        </small>
      </span>
      <Bursts bursts={bursts} />
    </div>
  );
}
