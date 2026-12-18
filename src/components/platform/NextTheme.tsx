"use client";

import { CategoryGlyph } from "@/components/ui/CategoryGlyph";
import { categoryById } from "@/platform/categories";
import { useToday } from "@/platform/hooks";
import { dateKeyForPuzzle, nextThemeDay } from "@/platform/theme";
import s from "./NextTheme.module.css";

/** The next theme day: once a week the whole Daily Set comes from one category. */
export function NextTheme() {
  const today = useToday();
  if (!today) return null;
  const next = nextThemeDay(today.puzzle + 1);
  if (!next) return null;
  const after = nextThemeDay(next.puzzle + 1);
  const cat = categoryById(next.category);
  const when = (p: number) => {
    const d = p - today.puzzle;
    return d === 1 ? "Tomorrow" : new Date(`${dateKeyForPuzzle(p)}T12:00:00`).toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "short" });
  };
  return (
    <div className={s.card} style={{ ["--tint" as string]: `var(--cat-${next.category})` }} data-testid="next-theme">
      <span className={s.icon}>
        <CategoryGlyph category={next.category} size={22} />
      </span>
      <div>
        <div className="eyebrow">Next theme day · {when(next.puzzle)}</div>
        <div className={s.title}>{cat.label} Sunday</div>
        <p className={s.body}>
          Every Sunday all three challenges come from one category. {after && <>After that: {categoryById(after.category).label}.</>}
        </p>
      </div>
    </div>
  );
}
