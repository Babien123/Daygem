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
 * - `linkTo="filter"` (Explore) filters the library; the active chip moves to the front and glows.
 * - `linkTo="page"` (home) opens the category's own page.
 * - `limit` shows only the most popular few plus a "More" chip that unfolds the rest.
 * - In Explore (`linkTo="filter"`) a "New" chip filters to recently launched games while there are any; `newActive` marks it chosen.
 */
export function CategoryChips({ active, showAll = true, limit, linkTo = "filter", newActive = false }: { active?: CategoryId; showAll?: boolean; limit?: number; linkTo?: "filter" | "page"; newActive?: boolean }) {
  const [open, setOpen] = useState(false);
  const live = CATALOG.filter((g) => g.status === "live");
  const fresh = newGameIds(dateKeyOf(new Date()));
  const newCount = linkTo === "filter" ? live.filter((g) => fresh.has(g.id)).length : 0;
  const byCat = new Map<string, string[]>();
  live.forEach((g) => byCat.set(g.category, [...(byCat.get(g.category) ?? []), g.title]));

  let cats = CATEGORIES.filter((c) => byCat.has(c.id));
  if (limit) cats = [...cats].sort((a, b) => POPULAR.indexOf(a.id) - POPULAR.indexOf(b.id));
  if (active) cats = [...cats.filter((c) => c.id === active), ...cats.filter((c) => c.id !== active)];
  const hidden = limit && !open ? cats.length - limit : 0;
  const shown = hidden > 0 ? cats.slice(0, limit) : cats;
  const href = (id: CategoryId) => (linkTo === "page" ? categoryHref(id) : `/explore?category=${id}`);

  const activeChip = active ? shown.find((c) => c.id === active) : undefined;
  const chip = (c: (typeof cats)[number]) => {
    const games = byCat.get(c.id) ?? [];
    return (
      <span key={c.id} className={s.wrap} style={{ ["--tint" as string]: `var(--cat-${c.id})` }}>
        <Link href={href(c.id)} className={s.chip} data-active={active === c.id || undefined} aria-current={active === c.id ? "page" : undefined} aria-describedby={`cat-tip-${c.id}`}>
          <CategoryGlyph category={c.id} size={15} />
          {c.label}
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
      {activeChip && chip(activeChip)}
      {showAll && (
        <Link href="/explore" className={s.chip} data-active={(!active && !newActive) || undefined}>
          All <span className="num">{live.length}</span>
        </Link>
      )}
      {newCount > 0 && (
        <Link href="/explore?category=new" className={`${s.chip} ${s.newChip}`} data-active={newActive || undefined} aria-current={newActive ? "page" : undefined} data-testid="chip-new">
          <span className={s.newDot} aria-hidden />
          New <span className="num">{newCount}</span>
        </Link>
      )}
      {shown.filter((c) => c !== activeChip).map(chip)}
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
