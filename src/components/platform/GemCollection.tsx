"use client";

import dynamic from "next/dynamic";
import { useCallback, useMemo, useState } from "react";
import { GemImage } from "@/components/gem/GemImage";
import { usePhone } from "@/components/mobile/usePhone";
import { GEMS, gemCollection, gemOfDay } from "@/platform/gems";
import { gamesForPuzzle } from "@/platform/schedule";
import { dateKeyForPuzzle } from "@/platform/theme";
import type { GameResult } from "@/platform/types";
import s from "./GemCollection.module.css";

const GemViewer = dynamic(() => import("@/components/gem/GemViewer").then((m) => m.GemViewer), { ssr: false });

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const dayLabel = (p: number) => new Date(`${dateKeyForPuzzle(p)}T12:00:00`).toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" });

/**
 * Profile: your display case. A lit shelf with every kind of Daygem (how many you have of each), and this
 * month as a case of little compartments: a gem for every day you finished the Daily Set.
 */
export function GemCollection({ results, today }: { results: readonly GameResult[]; today: number }) {
  const c = useMemo(() => gemCollection(results), [results]);
  const phone = usePhone();
  const [oddsOpen, setOddsOpen] = useState(false);
  /** The kind opened up close (index into GEMS), if any. */
  const [open, setOpen] = useState<number | null>(null);
  const closeViewer = useCallback(() => setOpen(null), []);
  const stepViewer = useCallback((dir: 1 | -1) => setOpen((i) => (i === null ? i : (i + dir + GEMS.length) % GEMS.length)), []);
  const totalWeight = GEMS.reduce((t, g) => t + g.weight, 0);
  const got = new Map(c.all.map((g) => [g.puzzle, g]));
  // Today's shards so far.
  const todayShards = useMemo(() => {
    const ids = new Set(results.filter((r) => r.mode === "daily" && r.puzzle === today).map((r) => r.gameId));
    return Math.min(3, gamesForPuzzle(today).filter((g) => ids.has(g)).length);
  }, [results, today]);

  // This month, Monday first.
  const todayDate = new Date(`${dateKeyForPuzzle(today)}T12:00:00`);
  const first = new Date(todayDate.getFullYear(), todayDate.getMonth(), 1, 12);
  const daysInMonth = new Date(todayDate.getFullYear(), todayDate.getMonth() + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const cells: (number | null)[] = [...Array.from({ length: lead }, () => null), ...Array.from({ length: daysInMonth }, (_, i) => today - (todayDate.getDate() - 1 - i))];
  const month = todayDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  return (
    <div className={s.wrap} data-testid="gem-collection">
      <div className={s.summary}>
        <div className={s.stat}>
          <b className="num" data-testid="gem-total">
            {c.total}
          </b>
          <span>{c.total === 1 ? "Daygem" : "Daygems"}</span>
        </div>
        <div className={s.stat}>
          <b className="num">{c.flawless}</b>
          <span>flawless</span>
        </div>
        <div className={s.stat}>
          <b className="num">
            {c.kinds}/{c.counts.length}
          </b>
          <span>kinds</span>
        </div>
      </div>

      <ul className={s.shelf} aria-label="Gem kinds">
        {c.counts.map(({ gem, count, flawless }, i) => (
          <li key={gem.id} className={s.tile} data-have={count > 0 || undefined} style={{ ["--glow" as string]: gem.glow, animationDelay: `${i * 60}ms` }}>
            <button type="button" className={s.tileBtn} onClick={() => setOpen(i)} aria-haspopup="dialog" data-testid={`gem-kind-${gem.id}`}>
              <span className={s.spot} aria-hidden />
              <GemImage gem={gem} shards={count > 0 ? 3 : 0} size={76} flawless={flawless > 0} alt={count > 0 ? `${gem.name} ×${count}` : `${gem.name}, not collected yet`} />
              <span className={s.name}>{count > 0 ? gem.name : "Undiscovered"}</span>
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
            </button>
          </li>
        ))}
      </ul>

      <div className={s.lower}>
      <div className={s.case}>
        <div className={s.caseHead}>
          <span className="eyebrow">{month} display case</span>
          <span className={s.legend}>
            <i data-k="got" /> forged <i data-k="miss" /> missed
          </span>
        </div>
        <div className={s.cal} role="list" aria-label={`${month}, day by day`}>
          {WEEKDAYS.map((d) => (
            <span key={d} className={s.wd} aria-hidden>
              {d}
            </span>
          ))}
          {cells.map((p, i) => {
            if (p === null) return <span key={`x${i}`} aria-hidden />;
            const date = i - lead + 1;
            if (p < 1) return <span key={p} className={s.cell} data-k="before" aria-hidden><em>{date}</em></span>;
            const g = got.get(p);
            const gem = gemOfDay(p);
            const isToday = p === today;
            const future = p > today;
            const k = g ? "got" : isToday ? "today" : future ? "future" : "miss";
            const label = `${dayLabel(p)}: ${future ? "still to come" : g ? `${gem.name}${g.flawless ? ", flawless" : ""}` : isToday ? `${gem.name}, ${todayShards} of 3 shards` : "missed"}`;
            return (
              <span key={p} className={s.cell} data-k={k} role="listitem" aria-label={label} title={label} style={{ ["--glow" as string]: gem.glow }}>
                <em>{date}</em>
                {g && <GemImage gem={gem} shards={3} size={44} flawless={g.flawless} glow={false} />}
                {isToday && !g && <GemImage gem={gem} shards={todayShards} size={44} glow={false} />}
              </span>
            );
          })}
        </div>
      </div>
      <div className={s.odds} data-closed={(phone && !oddsOpen) || undefined}>
        {phone ? (
          <button type="button" className={s.oddsToggle} aria-expanded={oddsOpen} onClick={() => setOddsOpen((v) => !v)}>
            <span className="eyebrow">Today&apos;s stone, odds</span>
            <span className={s.oddsPeek} aria-hidden>
              {GEMS.map((g) => (
                <GemImage key={g.id} gem={g} shards={3} size={20} glow={false} />
              ))}
            </span>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="m4 6 4 4 4-4" />
            </svg>
          </button>
        ) : (
          <span className="eyebrow">Today&apos;s stone, odds</span>
        )}
        <ul>
          {GEMS.map((g) => (
            <li key={g.id} style={{ ["--glow" as string]: g.glow }}>
              <GemImage gem={g} shards={3} size={26} glow={false} />
              <span className={s.oddsName}>{g.name}</span>
              <span className={s.oddsRarity}>{g.rarity}</span>
              <span className="num">{Math.round((100 * g.weight) / totalWeight)}%</span>
            </li>
          ))}
        </ul>
        <p>Same stone for everyone on a day. Beat your usual in all three games and yours is flawless.</p>
      </div>
      </div>
      {open !== null && <GemViewer gem={GEMS[open]!} mine={c.all.filter((g) => g.gem.id === GEMS[open]!.id)} onClose={closeViewer} onStep={stepViewer} />}
      <p className={s.note}>Every game of a Daily Set adds a shard; finish all three and the day&apos;s Daygem is forged. Beat your usual score in all three and it&apos;s flawless. Rarer stones come up less often.</p>
    </div>
  );
}
