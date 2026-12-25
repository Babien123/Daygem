"use client";

import Link from "next/link";
import { useMemo } from "react";
import { GemImage } from "@/components/gem/GemImage";
import { GameArt } from "@/components/platform/GameArt";
import { Countdown } from "@/components/platform/Countdown";
import { ReportTeaser } from "@/components/platform/ReportTeaser";
import { StayCard } from "@/components/app/StayCard";
import { ShareDay } from "@/components/platform/ShareDay";
import { StreakRisk } from "@/components/platform/StreakRisk";
import { CategoryGlyph } from "@/components/ui/CategoryGlyph";
import { Snowflake } from "@/components/ui/Glyphs";
import { StreakFlame } from "@/components/ui/StreakFlame";
import { gameById } from "@/games/registry";
import { categoryById } from "@/platform/categories";
import { todaysGem, weekGems } from "@/platform/gems";
import { WeekGems } from "./WeekGems";
import { useResults } from "@/platform/hooks";
import { GROUP_SIZE, MOVE_ZONE, TIERS, toughestToday } from "@/platform/league";
import { useDaily } from "@/platform/useDaily";
import { useLeague, useStreak } from "@/platform/useSocial";
import type { PlayableGame } from "@/platform/types";
import { TodayPhone } from "@/components/mobile/TodayPhone";
import { usePhone } from "@/components/mobile/usePhone";
import { useDayRanks } from "@/platform/day-ranks";
import { DailyDeck, DailyDeckSkeleton } from "./DailyDeck";
import { useDeckReveal } from "./useDeckReveal";
import s from "./HomeBento.module.css";

/** Popular free-play games: one memory, one reaction, one geography. */
const POPULAR_IDS = [["echo"], ["flinch"], ["borders", "warmer", "landmass"]] as const;

const weekday = (key: string) => new Date(`${key}T12:00:00`).toLocaleDateString("en-US", { weekday: "long" });

/** The home page: one bento of today's three, the gem being forged, streak, league and popular games. */
export function HomeBento() {
  // Phones get their own one-screen layout (client only: the set itself is client-only too).
  if (usePhone()) return <TodayPhone />;
  return <Bento />;
}

function Bento() {
  const daily = useDaily();
  const results = useResults();
  const st = useStreak();
  const league = useLeague();
  const puzzle = daily?.puzzle;
  const tough = useMemo(() => (puzzle ? toughestToday(results.filter((r) => r.puzzle !== puzzle), puzzle) : null), [results, puzzle]);
  const gemInfo = useMemo(() => (puzzle ? todaysGem(results, puzzle) : null), [results, puzzle]);
  const week = useMemo(() => (puzzle ? weekGems(results, puzzle) : null), [results, puzzle]);
  const doneIds = useMemo(() => (daily ? daily.slots.filter((x) => x.state === "done" && x.game).map((x) => x.game!.id) : []), [daily]);
  const ranks = useDayRanks(puzzle, doneIds);
  const { reveal, shards: shownShards, landed } = useDeckReveal(daily, gemInfo?.gem.glow ?? "#8b7cf6");
  const popular = POPULAR_IDS.map((ids) => ids.map((id) => gameById(id)).find((g): g is PlayableGame => !!g && g.status === "live")).filter((g) => !!g);

  if (!daily || !gemInfo) {
    return (
      <div className={`${s.bento} ${s.loading}`} aria-busy>
        <div className={`${s.tile} ${s.day}`} style={{ minHeight: 380 }}>
          <div className={s.dayHead}>
            <div>
              <div className="eyebrow">Daily Set</div>
              <div className={s.title}>Today&apos;s three</div>
            </div>
          </div>
          <div className={s.cards}>
            <DailyDeckSkeleton layout="fan" />
          </div>
        </div>
        <div className={`${s.tile} ${s.gem} skeleton`} />
        <div className={`${s.tile} ${s.stats} skeleton`} />
      </div>
    );
  }

  const allDone = daily.playableCount > 0 && daily.completed === daily.playableCount;
  const title = allDone ? "Today's set is done." : daily.theme ? `${categoryById(daily.theme).label} day` : "Today's three";
  const { gem, collected } = gemInfo;
  const shards = collected && !reveal ? 3 : shownShards;
  const left = daily.playableCount - daily.completed;

  // League: top five, plus you if you're further down.
  const rows = league ? league.rows.slice(0, MOVE_ZONE) : [];
  const youRow = league && league.you.rank > MOVE_ZONE ? league.you : null;

  return (
    <div className={s.bento} data-testid="today-hero">
      <section className={`${s.tile} ${s.day}`} aria-labelledby="today-heading">
        <div className={s.dayHead}>
          <div>
            <div className="eyebrow">
              Daily Set <span className="num">No. {daily.puzzle}</span> · {weekday(daily.dateKey)}
            </div>
            <h1 id="today-heading" className={s.title}>
              {title}
            </h1>
          </div>
          <div className={s.timer}>
            <span>New set in</span>
            <b>
              <Countdown />
            </b>
          </div>
        </div>
        {daily.theme && (
          <div className={s.theme} style={{ ["--tint" as string]: `var(--cat-${daily.theme})` }} data-testid="theme-banner">
            <CategoryGlyph category={daily.theme} size={16} />
            <span>
              <b>Theme Sunday.</b> All of today&apos;s games are {categoryById(daily.theme).label}.
            </span>
          </div>
        )}
        <div className={s.cards}>
          <DailyDeck slots={daily.slots} layout="fan" ranks={ranks} reveal={reveal} tough={tough?.gameId ?? null} gemGlow={gem.glow} />
        </div>
        {/* Mobile: the gem progress lives inside the today card. */}
        <Link href="/profile#gems" className={s.mProg}>
          <GemImage gem={gem} shards={shards} size={48} />
          <span>
            {collected ? (
              <>
                <b>{gem.name} forged{collected.flawless ? ", flawless" : ""}.</b> It&apos;s in your collection.
              </>
            ) : (
              <>
                <b>
                  {shards} of 3 shards.
                </b>{" "}
                Finish {left === 1 ? "the last game" : "all three"} to forge today&apos;s {gem.name}.
              </>
            )}
          </span>
        </Link>
        <div className={s.notes}>
          <StreakRisk />
          <ReportTeaser />
          {allDone && <ShareDay daily={daily} size="sm" />}
          {allDone && <StayCard nudge />}
        </div>
      </section>

      <Link href="/profile#gems" className={`${s.tile} ${s.gem}`} data-testid="home-gem" data-gem={gem.id} data-collected={collected ? true : undefined} style={{ ["--glow" as string]: gem.glow }}>
        <span className={`eyebrow ${s.gemLab}`}>Today&apos;s Daygem</span>
        <span className={s.gemArt}>
          <GemImage gem={gem} shards={shards} size={168} flawless={!!collected?.flawless} alt={`${gem.name}, ${shards} of 3 shards`} />
        </span>
        <span className={s.gemName}>
          {gem.name} <span className={s.rarity}>· {gem.rarity}</span>
        </span>
        <span className={s.gemSub}>
          {collected ? (collected.flawless ? "Forged flawless. You beat your usual in every game." : "Forged and in your collection.") : `${shards} of 3 shards. Finish ${left === 1 ? "the last game" : "all three"} to forge it.`}
        </span>
        <span className={s.shardRow} aria-hidden>
          {[0, 1, 2].map((i) => (
            <i key={i} data-on={i < shards || undefined} data-shard-slot={i + 1} data-landed={landed === i + 1 || undefined} />
          ))}
        </span>
        {week && <WeekGems days={week} inline size={26} />}
      </Link>

      <div className={`${s.tile} ${s.stats}`}>
        <Link href="/daily" className={s.stat} data-testid="hero-streak">
          <span className="eyebrow">Streak</span>
          <b className={`${s.big} ${s.flame} num`}>
            <StreakFlame streak={st?.current ?? 0} size={24} risk={!!st?.atRisk} />
            {st?.current ?? 0}
          </b>
          <small>
            {st?.freezeReady ? (
              <>
                <Snowflake size={11} /> freeze ready
              </>
            ) : (
              "freeze used"
            )}
            {st && st.best > 0 ? ` · best ${st.best}` : ""}
          </small>
        </Link>
        <Link href="/leagues" className={s.stat} data-testid="hero-league">
          <span className="eyebrow">League</span>
          <b className={`${s.big} num`}>{league ? `#${league.you.rank}` : "–"}</b>
          <small>{league ? `${TIERS[league.tier]} · ${league.you.total.toLocaleString("en-US")} pts` : " "}</small>
        </Link>
      </div>

      <section className={`${s.tile} ${s.pop}`} aria-labelledby="pop-heading">
        <div className={s.tileHead}>
          <h2 id="pop-heading" className="eyebrow">
            Popular games
          </h2>
          <Link href="/explore" className={s.more}>
            All games <span aria-hidden>→</span>
          </Link>
        </div>
        <div className={s.popGrid}>
          {popular.map((g) => (
            <Link key={g.id} href={`/play/${g.id}`} className={s.popCard} style={{ ["--c" as string]: `var(--cat-${g.category})` }}>
              <span className={s.popArt}>
                <GameArt id={g.id} category={g.category} Cover={g.Cover} bare />
              </span>
              <b>{g.title}</b>
              <small>
                <span className={s.popCat}>{categoryById(g.category).label}</span>
                <span className={s.popTag}>{g.tagline}</span>
              </small>
            </Link>
          ))}
        </div>
      </section>

      <Link href="/leagues" className={`${s.tile} ${s.league}`} data-testid="home-league">
        <span className="eyebrow">
          {league ? `${TIERS[league.tier]} League · this week` : "League"}
        </span>
        <ol className={s.table}>
          {rows.map((r) => (
            <li key={r.member.id} data-me={r.member.kind === "you" || undefined}>
              <em className="num">{r.rank}</em>
              <span className={s.who}>{r.member.kind === "you" ? "You" : r.member.name}</span>
              <span className="num">{r.total.toLocaleString("en-US")}</span>
            </li>
          ))}
          {youRow && (
            <li data-me className={s.gapRow}>
              <em className="num">{youRow.rank}</em>
              <span className={s.who}>You</span>
              <span className="num">{youRow.total.toLocaleString("en-US")}</span>
            </li>
          )}
        </ol>
        <span className={s.zone}>
          ▲ Top {MOVE_ZONE} of {GROUP_SIZE} move up on Sunday
        </span>
      </Link>
    </div>
  );
}
