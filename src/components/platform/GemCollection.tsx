"use client";

import { useMemo } from "react";
import { GemIcon } from "@/components/ui/GemIcon";
import { gemCollection, gemOfDay } from "@/platform/gems";
import { dateKeyForPuzzle } from "@/platform/theme";
import type { GameResult } from "@/platform/types";
import s from "./GemCollection.module.css";

const RECENT = 14;
const dayLabel = (p: number) => new Date(`${dateKeyForPuzzle(p)}T12:00:00`).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });

/** Profile: every gem you've collected by finishing a Daily Set, plus the last two weeks. */
export function GemCollection({ results, today }: { results: readonly GameResult[]; today: number }) {
  const c = useMemo(() => gemCollection(results), [results]);
  const got = new Map(c.all.map((g) => [g.puzzle, g]));
  const days = Array.from({ length: RECENT }, (_, i) => today - (RECENT - 1 - i)).filter((p) => p >= 1);

  return (
    <div className={s.wrap} data-testid="gem-collection">
      <div className={s.summary}>
        <span>
          <b className="num" data-testid="gem-total">{c.total}</b> {c.total === 1 ? "gem" : "gems"}
        </span>
        <span aria-hidden>·</span>
        <span>
          <b className="num">{c.flawless}</b> flawless
        </span>
        <span aria-hidden>·</span>
        <span>
          <b className="num">{c.kinds}</b>/{c.counts.length} kinds
        </span>
      </div>
      <ul className={s.grid}>
        {c.counts.map(({ gem, count, flawless }) => (
          <li key={gem.id} className={s.tile} data-have={count > 0 || undefined} style={{ ["--glow" as string]: gem.glow }}>
            <GemIcon gem={gem} size={44} dim={count === 0} flawless={flawless > 0} />
            <span className={s.name}>{count > 0 ? gem.name : "???"}</span>
            <span className={s.meta}>
              {count > 0 ? (
                <>
                  ×<span className="num">{count}</span>
                  {flawless ? ` · ${flawless} flawless` : ""}
                </>
              ) : (
                gem.rarity
              )}
            </span>
          </li>
        ))}
      </ul>
      <div className={s.recent} aria-label="Gems of the last two weeks">
        {days.map((p) => {
          const g = got.get(p);
          const gem = gemOfDay(p);
          const isToday = p === today;
          return (
            <span key={p} className={s.day} data-today={isToday || undefined} title={`${dayLabel(p)}: ${gem.name}${g ? (g.flawless ? ", collected (flawless)" : ", collected") : isToday ? ", still to collect" : ", missed"}`}>
              <GemIcon gem={gem} size={20} dim={!g} flawless={!!g?.flawless} />
            </span>
          );
        })}
      </div>
      <p className={s.note}>Finish every game of a Daily Set to collect that day&apos;s gem. Beat your usual score in all of them and it&apos;s flawless. Rarer gems come up less often.</p>
    </div>
  );
}
