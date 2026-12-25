"use client";

import { Snowflake } from "@/components/ui/Glyphs";
import { gamesForPuzzle } from "@/platform/schedule";
import type { StreakInfo } from "@/platform/streak";
import { dateKeyForPuzzle, puzzlesOfWeek, weekOf } from "@/platform/theme";
import type { GameResult } from "@/platform/types";
import s from "./PlayCalendar.module.css";

const MAX_WEEKS = 16;
const MIN_WEEKS = 1;
const DAYS = ["Mon", "", "Wed", "", "Fri", "", "Sun"];

/** The last 16 weeks of Daily play, one square per day: brighter means more of the set played. */
export function PlayCalendar({ results, today, streak }: { results: readonly GameResult[]; today: number; streak: StreakInfo }) {
  const count = new Map<number, number>();
  for (const r of results) if (r.mode === "daily" && r.puzzle) count.set(r.puzzle, (count.get(r.puzzle) ?? 0) + 1);
  const thisWeek = puzzlesOfWeek(today);
  // From the launch week, up to 16 weeks back.
  const WEEKS = Math.min(MAX_WEEKS, Math.max(MIN_WEEKS, weekOf(today) - weekOf(1) + 1));
  const weeks = Array.from({ length: WEEKS }, (_, w) => thisWeek.map((p) => p - (WEEKS - 1 - w) * 7));
  const played = [...count.keys()].filter((p) => p <= today).length;
  const month = (p: number) => new Date(`${dateKeyForPuzzle(p)}T12:00:00`).toLocaleDateString("en-US", { month: "short" });

  return (
    <div className={s.wrap} data-testid="calendar">
      <div className={s.scroll}>
        <div className={s.grid} style={{ gridTemplateColumns: `28px repeat(${WEEKS}, minmax(0, 26px))` }}>
          <span />
          {weeks.map((w, i) => (
            <span key={i} className={s.month}>
              {w[6]! >= 1 && (i === 0 || weeks[i - 1]![6]! < 1 || month(w[0]!) !== month(weeks[i - 1]![0]!)) ? month(Math.max(1, w[0]!)) : ""}
            </span>
          ))}
          {DAYS.map((d, row) => (
            <Row key={row} label={d} cells={weeks.map((w) => w[row]!)} count={count} today={today} streak={streak} />
          ))}
        </div>
      </div>
      <div className={s.legend}>
        <span>
          <b className="num">{played}</b> {played === 1 ? "day" : "days"} played
        </span>
        <span className={s.keys}>
          Less <i data-n="0" /> <i data-n="1" /> <i data-n="2" /> <i data-n="3" /> More
          <span className={s.snowKey}>
            <Snowflake size={11} /> freeze
          </span>
        </span>
      </div>
    </div>
  );
}

function Row({ label, cells, count, today, streak }: { label: string; cells: number[]; count: Map<number, number>; today: number; streak: StreakInfo }) {
  return (
    <>
      <span className={s.day}>{label}</span>
      {cells.map((p) => {
        if (p < 1 || p > today) return <span key={p} className={s.cell} data-off />;
        const n = count.get(p) ?? 0;
        const total = gamesForPuzzle(p).length || 3;
        const rescued = streak.rescued.has(p);
        const level = n === 0 ? (rescued ? 1 : 0) : n >= total ? 3 : n >= 2 ? 2 : 1;
        const frozen = streak.dayState(p) === "frozen";
        return (
          <span key={p} className={s.cell} data-n={level} data-today={p === today || undefined} data-frozen={frozen || undefined} title={`${dateKeyForPuzzle(p)}: ${n ? `${n} of ${total} played` : rescued ? "caught up the day after" : frozen ? "freeze used" : "not played"}`}>
            {frozen && <Snowflake size={9} />}
          </span>
        );
      })}
    </>
  );
}
