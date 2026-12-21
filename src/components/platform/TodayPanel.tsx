"use client";

import Link from "next/link";
import { useMemo } from "react";
import { usePhone } from "@/components/mobile/usePhone";
import { CategoryGlyph } from "@/components/ui/CategoryGlyph";
import { Snowflake } from "@/components/ui/Glyphs";
import { StreakFlame } from "@/components/ui/StreakFlame";
import { categoryById } from "@/platform/categories";
import { useResults } from "@/platform/hooks";
import { TIERS, toughestToday } from "@/platform/league";
import { useDaily } from "@/platform/useDaily";
import { useLeague, useStreak } from "@/platform/useSocial";
import { ReportTeaser } from "./ReportTeaser";
import { StreakRisk } from "./StreakRisk";
import { Countdown } from "./Countdown";
import { DailyChallengeCard } from "./DailyChallengeCard";
import { DailyStrip } from "./DailyStrip";
import { ShareDay } from "./ShareDay";
import { TodaysGem } from "./TodaysGem";
import s from "./TodayPanel.module.css";

const fmtDate = (key: string) =>
  new Date(`${key}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });

/** Today's Daily Set: heading, progress strip and the challenge cards. */
export function TodayPanel({ headingLevel = 1, compact = false, hero = false }: { headingLevel?: 1 | 2; compact?: boolean; hero?: boolean }) {
  const daily = useDaily();
  const results = useResults();
  const st = useStreak();
  const league = useLeague();
  // Phones always get the slim row cards.
  const phone = usePhone();
  const H = headingLevel === 1 ? "h1" : "h2";
  const puzzle = daily?.puzzle;
  // Ranked on the whole day's form, so it stays put; computed only from earlier days.
  const tough = useMemo(() => (puzzle ? toughestToday(results.filter((r) => r.puzzle !== puzzle), puzzle) : null), [results, puzzle]);

  if (!daily) {
    if (hero) return <section className={`${s.hero} ${s.heroSk}`} aria-busy><div className={`skeleton ${s.skTitle}`} /><div className={`skeleton ${s.skCompact}`} /><div className={`skeleton ${s.skCompact}`} /></section>;
    return (
      <section className={s.panel} data-compact={compact || undefined} aria-busy>
        <div className={`skeleton ${s.skTitle}`} />
        <div className={s.grid}>
          {[0, 1, 2].map((i) => (
            <div key={i} className={`skeleton ${compact ? s.skCompact : s.skCard}`} />
          ))}
        </div>
      </section>
    );
  }

  const allDone = daily.playableCount > 0 && daily.completed === daily.playableCount;

  const title = allDone ? "Today's set is done." : daily.theme ? `${categoryById(daily.theme).label} day` : hero ? "Today's three" : "Today's challenges";
  const flag = (gameId: string | undefined) => (tough && gameId === tough.gameId && daily.slots.some((x) => x.state === "open") ? "Toughest today" : undefined);

  if (hero) {
    return (
      <section className={s.hero} aria-labelledby="today-heading" data-testid="today-hero">
        <div className={s.heroHead}>
          <div className={s.titleBlock}>
            <div className="eyebrow">
              Daily Set <span className="num">No. {daily.puzzle}</span> · {fmtDate(daily.dateKey)}
            </div>
            <H id="today-heading" className={s.heroTitle}>
              {title}
            </H>
            <p className={s.heroLead}>
              {allDone
                ? "All three done. Play again to climb the leaderboards, share the day, or race yesterday's ghosts."
                : `The same three games for everyone. Play as often as you like, your best score counts. ${daily.completed} of ${daily.playableCount} played.`}
            </p>
          </div>
          <div className={s.tiles}>
            <Link href="/daily" className={s.tile} data-testid="hero-streak">
              <span className="eyebrow">Streak</span>
              <span className={`${s.tileBig} num`}>
                <StreakFlame streak={st?.current ?? 0} size={22} risk={!!st?.atRisk} />
                {st?.current ?? 0}
              </span>
              <span className={s.tileSub}>
                {st?.freezeReady ? (
                  <>
                    <Snowflake size={11} /> freeze ready
                  </>
                ) : (
                  "freeze used"
                )}
              </span>
            </Link>
            <Link href="/leagues" className={s.tile} data-testid="hero-league">
              <span className="eyebrow">League</span>
              <span className={`${s.tileBig} num`}>{league ? `#${league.you.rank}` : "–"}</span>
              <span className={s.tileSub}>{league ? `${TIERS[league.tier]} · ${league.you.total} pts` : " "}</span>
            </Link>
            <div className={s.tile}>
              <span className="eyebrow">Today</span>
              <span className={`${s.tileBig} num`}>{daily.total.toLocaleString("en-US")}</span>
              <span className={s.tileSub}>
                <span className={s.hideSm}>new set in </span>
                <Countdown />
              </span>
            </div>
          </div>
        </div>
        <div className={s.heroNotes}>
        <StreakRisk />
        <TodaysGem />
        <ReportTeaser />
        {daily.theme && (
          <div className={s.theme} style={{ ["--tint" as string]: `var(--cat-${daily.theme})` }} data-testid="theme-banner">
            <CategoryGlyph category={daily.theme} size={18} />
            <span>
              <b>Theme Sunday.</b> All of today&apos;s challenges are {categoryById(daily.theme).label} games.
            </span>
          </div>
        )}
        </div>
        <div className={s.heroGrid}>
          {daily.slots.map((slot) => (
            <DailyChallengeCard key={slot.index} slot={slot} level={headingLevel === 1 ? 2 : 3} compact flag={flag(slot.game?.id)} />
          ))}
        </div>
        <div className={s.heroFoot}>
          <DailyStrip slots={daily.slots} />
          <ShareDay daily={daily} size="sm" />
        </div>
      </section>
    );
  }

  return (
    <section className={s.panel} data-compact={compact || undefined} aria-labelledby="today-heading">
      <div className={s.head}>
        <div className={s.titleBlock}>
          <div className="eyebrow">
            Daily Set <span className="num">No. {daily.puzzle}</span> · {fmtDate(daily.dateKey)}
          </div>
          <H id="today-heading" className={s.title}>
            {title}
          </H>
        </div>
        <div className={s.summary}>
          <div className={s.total}>
            <span className="num">{daily.total}</span>
            <span className={s.of}>pts today</span>
          </div>
          <div className={s.next}>
            New set in <Countdown />
          </div>
          <div className={s.shareRow}>
            <ShareDay daily={daily} size="sm" />
          </div>
        </div>
      </div>
      {daily.theme && (
        <div className={s.theme} style={{ ["--tint" as string]: `var(--cat-${daily.theme})` }} data-testid="theme-banner">
          <CategoryGlyph category={daily.theme} size={18} />
          <span>
            <b>Theme Sunday.</b> All of today&apos;s challenges are {categoryById(daily.theme).label} games, including some you won&apos;t usually see in the Daily.
          </span>
        </div>
      )}
      <StreakRisk />
      <TodaysGem />
      <DailyStrip slots={daily.slots} />
      <div className={s.grid}>
        {daily.slots.map((slot) => (
          <DailyChallengeCard key={slot.index} slot={slot} level={headingLevel === 1 ? 2 : 3} compact={compact || phone} flag={flag(slot.game?.id)} />
        ))}
      </div>
    </section>
  );
}
