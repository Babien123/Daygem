"use client";

import { Flame, Snowflake } from "@/components/ui/Glyphs";
import { StreakFlame } from "@/components/ui/StreakFlame";
import { nextMilestone } from "@/platform/streak";
import { useToday } from "@/platform/hooks";
import { dateKeyForPuzzle, puzzlesOfWeek } from "@/platform/theme";
import { useStreak } from "@/platform/useSocial";
import { StreakRescue } from "./StreakRescue";
import s from "./StreakCard.module.css";

const DAY = ["M", "T", "W", "T", "F", "S", "S"];

/** Current streak, this week's days and the weekly freeze. */
export function StreakCard({ compact = false }: { compact?: boolean }) {
  const today = useToday();
  const st = useStreak();
  if (!today || !st) return <div className={`skeleton ${s.sk}`} />;
  const week = puzzlesOfWeek(today.puzzle);
  const usedDay = st.freezeUsedOn ? new Date(`${dateKeyForPuzzle(st.freezeUsedOn)}T12:00:00`).toLocaleDateString("en-US", { weekday: "long" }) : null;

  const caughtUp = week.find((p) => st.rescued.has(p));
  const caughtUpDay = caughtUp ? new Date(`${dateKeyForPuzzle(caughtUp)}T12:00:00`).toLocaleDateString("en-US", { weekday: "long" }) : null;

  return (
    <div className={s.card} data-hue="ember" data-compact={compact || undefined} data-testid="streak-card" data-streak={st.current}>
      <div className={s.top}>
        <span className={s.flame} data-on={st.current > 0 || undefined} data-risk={st.atRisk || undefined}>
          <StreakFlame streak={st.current} size={compact ? 24 : 30} risk={st.atRisk} />
        </span>
        <div className={s.count}>
          <span className={`${s.n} num`}>{st.current}</span>
          <span className={s.label}>{st.current === 1 ? "day streak" : "day streak"}</span>
        </div>
        <div className={s.best}>
          <span className="eyebrow">Best</span>
          <span className="num">{st.best}</span>
        </div>
      </div>
      {st.current > 0 && (
        <div className={s.goal} data-testid="streak-goal">
          <div className={s.goalText}>
            <span>Next milestone</span>
            <b className="num">
              {st.current} / {nextMilestone(st.current)} days
            </b>
          </div>
          <div className={s.goalTrack} aria-hidden>
            <span style={{ width: `${Math.min(100, (st.current / nextMilestone(st.current)) * 100)}%` }} />
          </div>
        </div>
      )}
      <ol className={s.week} aria-label="This week">
        {week.map((p, i) => {
          const state = st.dayState(p);
          return (
            <li key={p} className={s.day} data-state={state} title={p >= 1 ? `${dateKeyForPuzzle(p)}: ${st.rescued.has(p) ? "caught up" : state}` : "before launch"}>
              <span className={s.dot}>{state === "played" ? <Flame size={13} /> : state === "frozen" ? <Snowflake size={13} /> : null}</span>
              <span className={s.dl}>{DAY[i]}</span>
            </li>
          );
        })}
      </ol>
      <div className={s.freeze} data-ready={st.freezeReady || undefined} data-testid="freeze-status">
        <Snowflake size={15} />
        <span>
          {st.freezeReady ? (
            <>
              <b>Streak freeze ready.</b> Miss a day this week and it&apos;s used automatically.
            </>
          ) : (
            <>
              <b>Freeze used on {usedDay}.</b> A new one arrives on Monday.
            </>
          )}
        </span>
      </div>
      <div className={s.freeze} data-ready={st.rescueReady || undefined} data-kind="catchup" data-testid="catchup-status">
        <Flame size={15} />
        <span>
          {st.rescueReady ? (
            <>
              <b>Catch-up ready.</b> Miss a day and you can play it the day after, once a week.
            </>
          ) : (
            <>
              <b>{caughtUpDay} caught up.</b> You can do it again next week.
            </>
          )}
        </span>
      </div>
      {st.rescue && <StreakRescue />}
      {!compact && (
        <p className={s.msg}>
          {st.playedToday
            ? "Today counts. Come back tomorrow to keep it going."
            : st.atRisk
              ? "Play one of today's challenges to keep your streak."
              : "Play any daily challenge to start a streak."}
        </p>
      )}
    </div>
  );
}
