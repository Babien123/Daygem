"use client";

import { useEffect, useState } from "react";
import { StreakFlame } from "@/components/ui/StreakFlame";
import { untilMidnight } from "@/platform/streak";
import { useStreak } from "@/platform/useSocial";
import { StreakRescue } from "./StreakRescue";
import s from "./StreakRisk.module.css";

/**
 * "Your streak is in danger": shown when a streak is alive but today isn't played yet.
 * It gets louder in the evening (from 18:00) and says whether the weekly freeze would save it.
 */
export function StreakRisk({ action, rescue = true }: { action?: React.ReactNode; /** false where the page shows StreakRescue in a place of its own. */ rescue?: boolean }) {
  const st = useStreak();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  if (rescue && st?.rescue?.kind === "lost") return <StreakRescue />;
  if (!st || !now || !st.atRisk) return null;
  const left = untilMidnight(now);
  const evening = now.getHours() >= 18;
  const time = left.h > 0 ? `${left.h}h ${left.m}m` : `${left.m}m`;
  return (
    <div className={s.risk} data-urgent={evening || undefined} data-testid="streak-risk" role="status">
      <StreakFlame streak={st.current} size={26} risk />
      <div className={s.text}>
        <b>
          {evening ? "Your streak is in danger." : "Keep your streak alive."} <span className="num">{st.current}</span>-day streak, <span className="num">{time}</span> left today.
        </b>
        <span>
          {st.freezeReady
            ? "Miss today and this week's freeze is used up. Play one challenge to keep it for later."
            : st.rescueReady
              ? "Your freeze is used this week. Miss today and you can only save the streak by catching up tomorrow."
              : "Your freeze and your catch-up are used this week, so missing today ends the streak."}
        </span>
      </div>
      {action}
    </div>
  );
}
