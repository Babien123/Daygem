"use client";

import Link from "next/link";
import { useState } from "react";
import { CategoryGlyph } from "@/components/ui/CategoryGlyph";
import { CATALOG } from "@/games/registry";
import { CATEGORIES, categoryHref, POPULAR } from "@/platform/categories";
import { dateKeyOf } from "@/platform/daily";
import { newGameIds } from "@/platform/new-games";
import type { CategoryId } from "@/platform/types";
import s from "./CategoryChips.module.css";

/**
 * Category chips. Hovering (or focusing) a chip shows what the category is about and which games
 * are in it.
 * - `linkTo="filter"` (Explore) filters the library; the active chip lights up where it is (nothing moves).
 * - `linkTo="page"` (home) opens the category's own page.
 * - `limit` shows only the most popular few plus a "More" chip that unfolds the rest.
 * - In Explore (`linkTo="filter"`) a "New" chip filters to recently launched games while there are any; `newActive` marks it chosen.
 * - In Explore the row opens with "Recently played" (once `recentCount` > 0: someone who has played) and "Trending" (every game, most popular first: the
 *   list the page opens on, so there is no "All" chip), then "Favorites" once `favoriteCount` > 0;
 *   `listActive` marks the chosen one.
 */
export function CategoryChips({ active, limit, linkTo = "filter", newActive = false, listActive, favoriteCount = 0, recentCount = 0 }: { active?: CategoryId; limit?: number; linkTo?: "filter" | "page"; newActive?: boolean; listActive?: "trending" | "favorites" | "recent"; favoriteCount?: number; recentCount?: number }) {
  const [open, setOpen] = useState(false);
  const live = CATALOG.filter((g) => g.status === "live");
  const fresh = newGameIds(dateKeyOf(new Date()));
  const newCount = linkTo === "filter" ? live.filter((g) => fresh.has(g.id)).length : 0;
  const byCat = new Map<string, string[]>();
  live.forEach((g) => byCat.set(g.category, [...(byCat.get(g.category) ?? []), g.title]));

  let cats = CATEGORIES.filter((c) => byCat.has(c.id));
  if (limit) cats = [...cats].sort((a, b) => POPULAR.indexOf(a.id) - POPULAR.indexOf(b.id));
  const hidden = limit && !open ? cats.length - limit : 0;
  const shown = hidden > 0 ? cats.slice(0, limit) : cats;
  const href = (id: CategoryId) => (linkTo === "page" ? categoryHref(id) : `/explore?category=${id}`);

  const chip = (c: (typeof cats)[number]) => {
    const games = byCat.get(c.id) ?? [];
    return (
      <span key={c.id} className={s.wrap} style={{ ["--tint" as string]: `var(--cat-${c.id})` }}>
        <Link href={href(c.id)} className={s.chip} data-active={active === c.id || undefined} aria-current={active === c.id ? "page" : undefined} aria-describedby={`cat-tip-${c.id}`}>
          <CategoryGlyph category={c.id} size={15} />
          <span className={s.label}>{c.id === "sound" ? <>Sound<i> &amp; Rhythm</i></> : c.label}</span>
          <span className="num">{games.length}</span>
        </Link>
        <span className={s.tip} role="tooltip" id={`cat-tip-${c.id}`}>
          <span className={s.tipTitle}>
            <CategoryGlyph category={c.id} size={16} /> {c.label}
          </span>
          <span className={s.tipText}>{c.description}</span>
          <span className={s.tipGames}>{games.join(" · ")}</span>
        </span>
      </span>
    );
  };

  return (
    <nav className={s.chips} aria-label="Categories">
      {linkTo === "filter" && (recentCount > 0 || listActive === "recent") && (
        <Link href="/explore?category=recent" className={`${s.chip} ${s.recentChip}`} data-active={listActive === "recent" || undefined} aria-current={listActive === "recent" ? "page" : undefined} data-testid="chip-recent">
          <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden className={s.chipIcon}>
            <path d="M8 1.8a6.2 6.2 0 1 1-5.6 3.5M2 2.4v3.2h3.2M8 4.6V8l2.3 1.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className={s.label}>Recent<i>ly played</i></span>
        </Link>
      )}
      {linkTo === "filter" && (
        <Link href="/explore" className={`${s.chip} ${s.hotChip}`} data-active={listActive === "trending" || undefined} aria-current={listActive === "trending" ? "page" : undefined} data-testid="chip-trending">
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden className={s.chipIcon}>
            <path d="M8.6 1.2c.3 2.2-.6 3.4-1.6 4.6C6 7 5 8.2 5 10a3 3 0 0 0 6 0c0-.9-.3-1.6-.8-2.3 1.6.4 2.8 1.9 2.8 3.8A5 5 0 0 1 3 11.5c0-2.6 1.3-4.1 2.6-5.6C6.9 4.4 8.1 3 8.6 1.2Z" fill="currentColor" />
          </svg>
          <span className={s.label}>Trending</span>
        </Link>
      )}
      {linkTo === "filter" && (favoriteCount > 0 || listActive === "favorites") && (
        <Link href="/explore?category=favorites" className={`${s.chip} ${s.favChip}`} data-active={listActive === "favorites" || undefined} aria-current={listActive === "favorites" ? "page" : undefined} data-testid="chip-favorites">
          <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden className={s.chipIcon}>
            <path d="M12 20.3s-7.6-4.6-9.3-9.4C1.6 7.7 3.6 4.5 6.9 4.2c2-.2 3.7.9 5.1 2.7 1.4-1.8 3.1-2.9 5.1-2.7 3.3.3 5.3 3.5 4.2 6.7-1.7 4.8-9.3 9.4-9.3 9.4Z" fill="currentColor" />
          </svg>
          <span className={s.label}>Favorites</span> <span className="num">{favoriteCount}</span>
        </Link>
      )}
      {/* No New chip in the row (Gustav, Dec 2026: it earned no place). It shows only while that list is open. */}
      {newActive && newCount > 0 && (
        <Link href="/explore?category=new" className={`${s.chip} ${s.newChip}`} data-active={newActive || undefined} aria-current={newActive ? "page" : undefined} data-testid="chip-new">
          <span className={s.newDot} aria-hidden />
          New <span className="num">{newCount}</span>
        </Link>
      )}
      {shown.map(chip)}
      {limit && cats.length > limit && (
        <button type="button" className={`${s.chip} ${s.more}`} onClick={() => setOpen(!open)} aria-expanded={open}>
          {open ? "Less" : `More`}
          {!open && <span className="num">+{hidden}</span>}
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden style={{ transform: open ? "rotate(180deg)" : undefined, transition: "transform 200ms" }}>
            <path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}
    </nav>
  );
}
