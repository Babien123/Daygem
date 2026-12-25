"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FxLayer } from "@/components/platform/FxLayer";
import { SoundToggle } from "@/components/platform/SoundToggle";
import { Icon } from "@/components/ui/Icon";
import { Snowflake } from "@/components/ui/Glyphs";
import { StreakFlame } from "@/components/ui/StreakFlame";
import { useMemo } from "react";
import { GemImage } from "@/components/gem/GemImage";
import { GEMS, gemCollection, gemOfDay } from "@/platform/gems";
import { useResults, useToday } from "@/platform/hooks";
import { TIERS } from "@/platform/league";
import { useLeague, useStreak } from "@/platform/useSocial";
import { useShownStreak, useStreakBurning } from "@/platform/streak-moment";
import { AdminChip } from "./AdminChip";
import { Logo } from "./LiveLogo";
import { isActive, NAV } from "./nav";
import s from "./Header.module.css";

export function Header() {
  const pathname = usePathname();
  const today = useToday();
  const st = useStreak();
  const streak = useShownStreak(st?.current ?? 0);
  const burning = useStreakBurning();
  const results = useResults();
  const gems = useMemo(() => gemCollection(results).total, [results]);
  const league = useLeague();

  return (
    <header className={s.header}>
      <div className={s.inner}>
        <Link href="/" className={s.brand}>
          <Logo />
          <span className="sr-only"> home</span>
        </Link>

        <nav className={s.nav} aria-label="Main">
          {NAV.filter((n) => n.href !== "/profile").map((n) => (
            <Link key={n.href} href={n.href} className={s.link} data-active={isActive(pathname, n.href) || undefined} aria-current={isActive(pathname, n.href) ? "page" : undefined}>
              {n.label}
            </Link>
          ))}
        </nav>

        <div className={s.right}>
          <AdminChip className={`${s.chip} ${s.admin}`} />
          <span className={`${s.chip} ${s.puzzle} num`} title="Today's puzzle number">
            {today ? `No. ${today.puzzle}` : <span className={`skeleton ${s.chipSkel}`} />}
          </span>
          <Link
            href="/daily"
            className={`${s.chip} ${streak ? s.streakOn : ""} ${st?.atRisk ? s.atRisk : ""} num`}
            title={st ? `${streak}-day streak${st.atRisk ? ", play today to keep it" : ""} · freeze ${st.freezeReady ? "ready" : "used this week"}` : "Daily streak"}
            data-testid="header-streak"
          >
            <StreakFlame streak={streak} size={15} risk={!!st?.atRisk && !burning} /> {streak}
            {st && !st.freezeReady && <Snowflake size={11} className={s.frozenMark} />}
            <span className="sr-only"> day streak</span>
          </Link>
          <Link href="/profile#gems" className={`${s.chip} ${s.gems} num`} title={`${gems} Daygem${gems === 1 ? "" : "s"} collected`} data-testid="header-gems">
            {today && <GemImage gem={gemOfDay(today.puzzle)} shards={3} size={20} glow={false} />}
            {gems}
            <span className="sr-only"> Daygems</span>
          </Link>
          {/* Phones: the league sits in the top bar next to the streak and gems. */}
          <Link href="/leagues" className={`${s.chip} ${s.league} num`} data-testid="header-league" title={league ? `${TIERS[league.tier]} League, you're #${league.you.rank}` : "League"}>
            {league && <GemImage gem={GEMS[league.tier]!} shards={3} size={20} glow={false} />}
            {league ? `#${league.you.rank}` : "–"}
            <span className="sr-only"> in your league</span>
          </Link>
          <SoundToggle className={`${s.avatar} ${s.sound}`} />
          <Link
            href="/profile"
            className={s.avatar}
            aria-label="Your profile"
            data-active={isActive(pathname, "/profile") || undefined}
            aria-current={isActive(pathname, "/profile") ? "page" : undefined}
          >
            <Icon name="profile" size={18} />
          </Link>
        </div>
      </div>
      <FxLayer />
    </header>
  );
}
