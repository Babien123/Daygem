"use client";

import Link from "next/link";
import { useMemo } from "react";
import { GemImage } from "@/components/gem/GemImage";
import { gameById } from "@/games/registry";
import { useDayBoard, useDayRanks } from "@/platform/day-ranks";
import { gemOfDay } from "@/platform/gems";
import { useResults } from "@/platform/hooks";
import { ordinal } from "@/platform/rank";
import { yesterdaySummary } from "@/platform/yesterday";
import type { DeckExtra } from "./DailyDeck";
import s from "./YesterdayCard.module.css";

/**
 * The card at the very bottom of today's pile: how yesterday's set went, with your final places now
 * that the day is closed. Null when you didn't play yesterday. Places come from the server only.
 */
export function useYesterdayCard(today: number | undefined): DeckExtra | null {
  const results = useResults();
  const y = useMemo(() => (today ? yesterdaySummary(results, today) : null), [results, today]);
  const playedIds = useMemo(() => (y ? y.rows.filter((r) => r.score !== null).map((r) => r.gameId) : []), [y]);
  const ranks = useDayRanks(y?.puzzle, playedIds);
  const board = useDayBoard(y?.puzzle, !!y?.complete);
  return useMemo(() => {
    if (!y) return null;
    const gem = gemOfDay(y.puzzle);
    return {
      id: "yesterday",
      label: `Yesterday, Daily Set number ${y.puzzle}: ${y.total.toLocaleString("en-US")} points in ${y.played} of ${y.rows.length} games`,
      lip: "Yesterday",
      lipRight: board ? ordinal(board.rank) : y.total.toLocaleString("en-US"),
      node: (
        <div className={s.card} data-testid="yesterday-card">
          <div className={s.head}>
            <div>
              <div className={s.eyebrow}>
                Yesterday · <span className="num">No. {y.puzzle}</span>
              </div>
              <div className={s.total}>
                <b className="num">{y.total.toLocaleString("en-US")}</b>
                <span>points</span>
              </div>
              {board && (
                <div className={s.day}>
                  <b>{ordinal(board.rank)}</b> of <span className="num">{board.players.toLocaleString("en-US")}</span> on the day
                </div>
              )}
            </div>
            <span className={s.gem} data-got={y.complete || undefined}>
              <GemImage gem={gem} shards={y.complete ? 3 : y.played} size={64} alt={y.complete ? `${gem.name} collected` : `${gem.name}, ${y.played} of ${y.rows.length} shards`} />
            </span>
          </div>
          <ul className={s.rows}>
            {y.rows.map((r) => {
              const g = gameById(r.gameId);
              const rank = ranks[r.gameId];
              return (
                <li key={r.gameId} data-missed={r.score === null || undefined} style={{ ["--c" as string]: g ? `var(--cat-${g.category})` : "var(--text-3)" }}>
                  <i aria-hidden />
                  <span>{g?.title ?? r.gameId}</span>
                  {r.score === null ? (
                    <em>Not played</em>
                  ) : (
                    <>
                      <b className="num">{r.score.toLocaleString("en-US")}</b>
                      <em className="num">{rank ? `${ordinal(rank.rank)} of ${rank.players.toLocaleString("en-US")}` : ""}</em>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
          <Link href="/archive" className={s.more} data-primary>
            Past sets <span aria-hidden>→</span>
          </Link>
        </div>
      ),
    };
  }, [y, ranks, board]);
}
