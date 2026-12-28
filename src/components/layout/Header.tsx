"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLit } from "@/components/console/ambient";
import { CIcon } from "@/components/console/icons";
import { FxLayer } from "@/components/platform/FxLayer";
import { SoundToggle } from "@/components/platform/SoundToggle";
import { Snowflake } from "@/components/ui/Glyphs";
import { StreakFlame } from "@/components/ui/StreakFlame";
import { usePlayer } from "@/platform/hooks";
import { displayName } from "@/platform/player";
import { useStreak } from "@/platform/useSocial";
import { useShownStreak, useStreakBurning } from "@/platform/streak-moment";
import { AdminChip } from "./AdminChip";
import { Logo } from "./LiveLogo";
import { inSection, NAV } from "./nav";
import s from "./Header.module.css";

/** The top bar: the logo, the three places (on wide screens) and your streak. */
export function Header() {
  const pathname = usePathname();
  const lit = useLit();
  const st = useStreak();
  const streak = useShownStreak(st?.current ?? 0);
  const burning = useStreakBurning();
  const player = usePlayer();
  const name = displayName(player);
  const youActive = inSection(pathname, NAV[2]!);

  return (
    <header className={s.header} data-lit={lit} data-play={pathname.startsWith("/play/") || undefined}>
      <div className={s.inner}>
        <Link href="/" className={s.brand}>
          <Logo height={24} />
          <span className="sr-only"> home</span>
        </Link>

        <nav className={s.nav} aria-label="Main">
          {NAV.map((n) => {
            const on = inSection(pathname, n);
            return (
              <Link key={n.href} href={n.href} className={s.link} data-active={on || undefined} aria-current={on ? "page" : undefined}>
                <CIcon name={n.icon} size={18} />
                {n.label}
              </Link>
            );
          })}
        </nav>

        <div className={s.right}>
          <AdminChip className={`${s.chip} ${s.admin}`} />
          <Link
            href="/profile"
            className={`${s.chip} ${st?.atRisk ? s.atRisk : ""}`}
            title={st ? `${streak} day streak${st.atRisk ? ", play today to keep it" : ""}. Freeze ${st.freezeReady ? "ready" : "used this week"}` : "Day streak"}
            data-testid="header-streak"
          >
            <StreakFlame streak={streak} size={17} risk={!!st?.atRisk && !burning} />
            <span>
              <strong className="num">{streak}</strong>
              <span className={s.streakWords}> day streak</span>
            </span>
            {st && !st.freezeReady && <Snowflake size={11} className={s.frozenMark} />}
          </Link>
          <SoundToggle className={s.round} settings />
          <Link href="/profile" className={`${s.chip} ${s.me}`} data-active={youActive || undefined} aria-label="You">
            <i aria-hidden>{(name[0] ?? "Y").toUpperCase()}</i>
            <span>{name}</span>
          </Link>
        </div>
      </div>
      <FxLayer />
    </header>
  );
}
