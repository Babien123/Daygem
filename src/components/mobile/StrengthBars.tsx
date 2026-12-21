"use client";

import Link from "next/link";
import { strengths } from "@/components/platform/StrengthRadar";
import { CategoryGlyph } from "@/components/ui/CategoryGlyph";
import { CATEGORIES, categoryHref } from "@/platform/categories";
import type { GameResult } from "@/platform/types";
import s from "./StrengthBars.module.css";

/** Your strengths on a phone: one bar per category you've played, best first, each in its category's colour. */
export function StrengthBars({ results }: { results: readonly GameResult[] }) {
  const st = strengths(results);
  const rows = CATEGORIES.filter((c) => st.has(c.id))
    .map((c) => ({ c, ...st.get(c.id)! }))
    .sort((a, b) => b.value - a.value);
  const ranked = rows.filter((r) => r.runs >= 2);
  const unplayed = CATEGORIES.filter((c) => !st.has(c.id));

  return (
    <div className={s.wrap} data-testid="strengths">
      {ranked.length >= 2 && (
        <div className={s.duo}>
          <div className={s.pick} style={{ ["--c" as string]: `var(--cat-${ranked[0]!.c.id})` }}>
            <span>Strongest</span>
            <b>
              {ranked[0]!.c.label} <em className="num">{ranked[0]!.value}</em>
            </b>
          </div>
          <div className={s.pick} style={{ ["--c" as string]: `var(--cat-${ranked[ranked.length - 1]!.c.id})` }}>
            <span>Most room to grow</span>
            <b>
              {ranked[ranked.length - 1]!.c.label} <em className="num">{ranked[ranked.length - 1]!.value}</em>
            </b>
          </div>
        </div>
      )}
      {rows.length > 0 ? (
        <ul className={s.bars}>
          {rows.map(({ c, value }, i) => (
            <li key={c.id} style={{ ["--c" as string]: `var(--cat-${c.id})` }}>
              <Link href={categoryHref(c.id)} className={s.bar}>
                <span className={s.glyph}>
                  <CategoryGlyph category={c.id} size={16} />
                </span>
                <span className={s.label}>{c.label.replace(" & Rhythm", "")}</span>
                <span className={s.track} aria-hidden>
                  <i style={{ width: `${value}%`, animationDelay: `${i * 50}ms` }} />
                </span>
                <span className={`${s.val} num`}>{value}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className={s.note}>Play a couple of games in two or more categories and your strengths will show here.</p>
      )}
      {rows.length > 0 && unplayed.length > 0 && (
        <div className={s.rest}>
          <span>Not played yet</span>
          <div>
            {unplayed.map((c) => (
              <Link key={c.id} href={categoryHref(c.id)} aria-label={c.label} style={{ ["--c" as string]: `var(--cat-${c.id})` }}>
                <CategoryGlyph category={c.id} size={15} />
              </Link>
            ))}
          </div>
        </div>
      )}
      {rows.length > 0 && <p className={s.note}>Accuracy and speed over your last 30 runs in each category, 0 to 100.</p>}
    </div>
  );
}
