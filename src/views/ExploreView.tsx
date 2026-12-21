import { CategoryGlyph } from "@/components/ui/CategoryGlyph";
import { GameArt } from "@/components/platform/GameArt";
import { GameCard } from "@/components/platform/GameCard";
import { NewBadge } from "@/components/platform/NewBadge";
import { CATALOG, HOME_PICKS } from "@/games/registry";
import Link from "next/link";
import { CATEGORIES, categoryById, categoryHref } from "@/platform/categories";
import { CategoryChips } from "@/components/platform/CategoryChips";
import { dateKeyOf } from "@/platform/daily";
import { newGameIds } from "@/platform/new-games";
import type { CategoryId } from "@/platform/types";
import s from "@/app/explore/explore.module.css";

export function ExploreView({ category }: { category?: string }) {
  const active = CATEGORIES.find((c) => c.id === category)?.id as CategoryId | undefined;
  // "?category=new": recently launched games (new-games.ts), newest batch's categories in library order.
  const fresh = category === "new" ? newGameIds(dateKeyOf(new Date())) : null;
  const games = active ? CATALOG.filter((g) => g.category === active) : fresh ? CATALOG.filter((g) => fresh.has(g.id)) : CATALOG;
  const live = games.filter((g) => g.status === "live");
  const upcoming = games.filter((g) => g.status !== "live");
  const picks = HOME_PICKS.map((id) => CATALOG.find((g) => g.id === id)).filter((g) => g !== undefined && g.status === "live");

  return (
    <div className="page">
      <header className={s.head}>
        <div className="eyebrow">Library</div>
        <h1 className={s.title}>Explore</h1>
        <p className={s.lead}>Play any game, any time. Every one has its own leaderboard. Daily challenges are drawn from this library.</p>
      </header>

      <div className={s.filters}>
        <CategoryChips active={active} newActive={!!fresh} />
      </div>
      {fresh && (
        <p className={s.catLead} data-testid="explore-new-lead">
          Recently added games. The New badge goes away once you&apos;ve played one.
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

      {games.length === 0 && <p className={s.empty}>{fresh ? "No new games right now. Check back soon." : "No games in this category yet. It is on the roadmap."}</p>}

      {/* Phones, all categories: one swipeable shelf per category instead of a 78-card column. */}
      {!active && !fresh && (
        <div className={s.shelves}>
          {/* The best ones first, on bigger cards. */}
          <section className={`${s.shelf} ${s.top}`} aria-label="Start here" data-testid="explore-picks">
            <div className={s.shelfHead}>
              <b>Start here</b>
              <span>Our best {picks.length}</span>
            </div>
            <div className={s.shelfRow}>
              {picks.map((g) => (
                <Link key={g!.id} href={`/play/${g!.id}?mode=practice`} className={s.tile} style={{ ["--c" as string]: `var(--cat-${g!.category})` }}>
                  <span className={s.tileArt}>
                    <GameArt id={g!.id} category={g!.category} Cover={g!.status === "live" ? g!.Cover : undefined} bare />
                    <span className={s.tileCat}>{categoryById(g!.category).label}</span>
                  </span>
                  <b>{g!.title}</b>
                  <small>{g!.tagline}</small>
                </Link>
              ))}
            </div>
          </section>
          {CATEGORIES.map((c) => {
            const list = live.filter((g) => g.category === c.id);
            if (!list.length) return null;
            return (
              <section key={c.id} className={s.shelf} style={{ ["--c" as string]: `var(--cat-${c.id})` }} aria-label={c.label}>
                <Link href={categoryHref(c.id)} className={s.shelfHead}>
                  <CategoryGlyph category={c.id} size={18} />
                  <b>{c.label}</b>
                  <span className="num">{list.length}</span>
                  <span aria-hidden className={s.shelfMore}>→</span>
                </Link>
                <div className={s.shelfRow}>
                  {list.map((g) => (
                    <Link key={g.id} href={`/play/${g.id}?mode=practice`} className={s.tile}>
                      <NewBadge gameId={g.id} placement="tile" />
                      <span className={s.tileArt}>
                        <GameArt id={g.id} category={g.category} Cover={g.status === "live" ? g.Cover : undefined} bare />
                      </span>
                      <b>{g.title}</b>
                      <small>{g.tagline}</small>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {live.length > 0 && (
        <section className={`${s.group} ${active || fresh ? "" : s.wide}`}>
          <h2 className={s.groupTitle}>Play now</h2>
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
