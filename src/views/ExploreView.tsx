import { CategoryGlyph } from "@/components/ui/CategoryGlyph";
import { GameCard } from "@/components/platform/GameCard";
import { CATALOG } from "@/games/registry";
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

  return (
    <div className="page">
      <header className={s.head}>
        <div className="eyebrow">Library</div>
        <h1 className={s.title}>Explore</h1>
        <p className={s.lead}>Every game is playable any time in practice mode. Daily challenges are drawn from this library.</p>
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

      {live.length > 0 && (
        <section className={s.group}>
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
