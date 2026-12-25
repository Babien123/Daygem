"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Snowflake } from "@/components/ui/Glyphs";
import { StreakFlame } from "@/components/ui/StreakFlame";
import { catchUpGames, catchUpHref } from "@/platform/catch-up";
import { untilMidnight } from "@/platform/streak";
import { useStreak } from "@/platform/useSocial";
import s from "./StreakRescue.module.css";

/**
 * "Save your streak": yesterday was missed and can still be caught up today. One tap opens the
 * quickest of yesterday's games; its start screen offers the others. `lostOnly`:
 * not when the freeze already saved the streak.
 */
export function StreakRescue({ lostOnly = false }: { lostOnly?: boolean }) {
  const rescue = useStreak()?.rescue ?? null;
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  if (!rescue || !now || (lostOnly && rescue.kind !== "lost")) return null;
  const game = catchUpGames(rescue.puzzle)[0];
  if (!game) return null;
  const { h, m } = untilMidnight(now);
  const lost = rescue.kind === "lost";
  return (
    <Link href={catchUpHref(game.id, rescue.puzzle)} className={s.rescue} data-kind={rescue.kind} data-testid="streak-rescue">
      {lost ? <StreakFlame streak={rescue.streak} size={26} risk /> : <Snowflake size={20} className={s.snow} />}
      <span className={s.text}>
        <b>{lost ? `Save your ${rescue.streak}-day streak` : "Get your freeze back"}</b>
        <span>
          Play yesterday · {h > 0 ? `${h}h ${m}m` : `${m}m`} left
        </span>
      </span>
      <span className={s.go} aria-hidden>
        {lost ? "Save" : "Play"}
      </span>
    </Link>
  );
}
