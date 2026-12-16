"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Flame, Snowflake } from "@/components/ui/Glyphs";
import { useResults, useToday } from "@/platform/hooks";
import { TIERS } from "@/platform/league";
import { useLeague, useStreak } from "@/platform/useSocial";
import s from "./YourWeek.module.css";

/** Last seven puzzles from this player's own results, plus streak and league place. */
export function YourWeek() {
  const today = useToday();
  const results = useResults();
  const st = useStreak();
  const league = useLeague();
  if (!today || !st) return <div className={`skeleton ${s.sk}`} />;

  const days = Array.from({ length: 7 }, (_, i) => today.puzzle - 6 + i);
  const totals = days.map((p) => results.filter((r) => r.mode === "daily" && r.puzzle === p).reduce((sum, r) => sum + r.score, 0));
  const played = totals.filter((t) => t > 0).length;
  const max = Math.max(1, ...totals);

  return (
    <div className={s.card}>
      <div className={s.stats}>
        <div>
          <div className="eyebrow">Streak</div>
          <div className={`${s.big} num`}>
            <Flame size={22} className={st.current ? s.flameOn : s.flame} />
            {st.current}
          </div>
        </div>
        <div>
          <div className="eyebrow">Days played</div>
          <div className={`${s.big} num`}>
            {played}
            <span className={s.dim}>/7</span>
          </div>
        </div>
        {league && (
          <Link href="/leagues" className={s.league} data-testid="week-league">
            <div className="eyebrow">League</div>
            <div className={`${s.big} num`}>
              #{league.you.rank}
              <span className={s.dim}> {TIERS[league.tier]}</span>
            </div>
          </Link>
        )}
      </div>
      <div className={s.bars} aria-label="Daily totals, last seven days">
        {days.map((p, i) => {
          const frozen = st.dayState(p) === "frozen";
          return (
            <div key={p} className={s.barCol}>
              <div className={s.barTrack} data-frozen={frozen || undefined}>
                {frozen && <Snowflake size={14} className={s.snow} />}
                <span className={s.bar} data-today={p === today.puzzle || undefined} style={{ height: `${totals[i] ? Math.max(6, (totals[i]! / max) * 100) : 0}%` }} />
              </div>
              <span className={`${s.barLabel} num`}>{p > 0 ? p : "·"}</span>
            </div>
          );
        })}
      </div>
      <p className={s.note}>
        {st.freezeReady ? "Your streak freeze for this week is ready." : "This week's streak freeze is used."} Results are saved on this device until accounts launch.
      </p>
      {played === 0 && (
        <Button href="/daily" variant="secondary" size="sm">
          Start today&apos;s set
        </Button>
      )}
    </div>
  );
}
