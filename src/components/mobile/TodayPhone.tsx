"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { DailyDeck, DailyDeckSkeleton, DeckDots } from "@/components/home/DailyDeck";
import { GemSocket } from "@/components/home/GemSocket";
import { NewShelf } from "@/components/home/NewShelf";
import { WeekGems } from "@/components/home/WeekGems";
import { useYesterdayCard } from "@/components/home/YesterdayCard";
import { useDeckReveal } from "@/components/home/useDeckReveal";
import { Countdown } from "@/components/platform/Countdown";
import { ReportTeaser } from "@/components/platform/ReportTeaser";
import { StayCard } from "@/components/app/StayCard";
import { ShareDay } from "@/components/platform/ShareDay";
import { StreakRescue } from "@/components/platform/StreakRescue";
import { StreakRisk } from "@/components/platform/StreakRisk";
import { Button } from "@/components/ui/Button";
import { CategoryGlyph } from "@/components/ui/CategoryGlyph";
import { Icon } from "@/components/ui/Icon";
import { LIVE_GAMES } from "@/games/registry";
import { CATEGORIES, categoryById } from "@/platform/categories";
import { useDayBoard, useDayRanks } from "@/platform/day-ranks";
import { todaysGem, weekGems } from "@/platform/gems";
import { useResults } from "@/platform/hooks";
import { toughestToday } from "@/platform/league";
import { ordinal } from "@/platform/rank";
import { hasSeen } from "@/platform/seen";
import { useDaily } from "@/platform/useDaily";
import s from "./TodayPhone.module.css";

const GemMoment = dynamic(() => import("@/components/gem/GemMoment").then((m) => m.GemMoment), { ssr: false });

const weekday = (key: string) => new Date(`${key}T12:00:00`).toLocaleDateString("en-US", { weekday: "long" });

/**
 * Today on a phone, top to bottom: the set and its clock, today's games as a deck of cards, the gem's
 * socket, then free play. Everything that matters fits above the tab bar without scrolling.
 */
export function TodayPhone() {
  const router = useRouter();
  const daily = useDaily();
  const results = useResults();
  const puzzle = daily?.puzzle;
  const gemInfo = useMemo(() => (puzzle ? todaysGem(results, puzzle) : null), [results, puzzle]);
  const yesterday = useYesterdayCard(puzzle);
  const week = useMemo(() => (puzzle ? weekGems(results, puzzle) : null), [results, puzzle]);
  const tough = useMemo(() => (puzzle ? toughestToday(results.filter((r) => r.puzzle !== puzzle), puzzle) : null), [results, puzzle]);
  const doneIds = useMemo(() => (daily ? daily.slots.filter((x) => x.state === "done" && x.game).map((x) => x.game!.id) : []), [daily]);
  const ranks = useDayRanks(puzzle, doneIds);
  const { reveal, shards, landed } = useDeckReveal(daily, gemInfo?.gem.glow ?? "#8b7cf6");
  const allDone = !!daily && daily.playableCount > 0 && daily.completed === daily.playableCount;
  const dayBoard = useDayBoard(puzzle, allDone);
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const g of LIVE_GAMES) c[g.category] = (c[g.category] ?? 0) + 1;
    return c;
  }, []);

  // The gem is put together once: here if the results screen didn't get to it first.
  const [fusedSeen, setFusedSeen] = useState(true);
  const [moment, setMoment] = useState(false);
  useEffect(() => {
    if (puzzle !== undefined) setFusedSeen(hasSeen(puzzle, "fused", 3));
  }, [puzzle, allDone]);

  const playRandom = () => {
    const g = LIVE_GAMES[Math.floor(Math.random() * LIVE_GAMES.length)];
    if (g) router.push(`/play/${g.id}`);
  };

  if (!daily || !gemInfo) {
    return (
      <div className={s.wrap} aria-busy>
        <div className={s.head}>
          <div>
            <div className={s.eyebrow}>Daily Set</div>
            <div className={s.title}>Today&apos;s three</div>
          </div>
        </div>
        <div className={s.deckWrap}>
          <DailyDeckSkeleton layout="stack" />
          <DeckDots slots={[]} nextIndex={undefined} />
        </div>
        <div className={`skeleton ${s.skelSocket}`} />
      </div>
    );
  }

  const title = allDone ? "Today's set is done." : daily.theme ? `${categoryById(daily.theme).label} day` : "Today's three";
  const nextIdx = daily.slots.find((x) => x.state === "open")?.index;
  const { gem, collected } = gemInfo;
  const settled = allDone && !reveal;
  const ready = settled && !!collected && !fusedSeen;

  return (
    <div className={s.wrap} data-testid="today-hero" style={{ ["--glow" as string]: gem.glow }}>
      <StreakRescue lostOnly />
      <section className={s.head} aria-labelledby="today-heading">
        <div>
          <div className={s.eyebrow}>
            Daily Set <span className="num">No. {daily.puzzle}</span> · {weekday(daily.dateKey)}
          </div>
          <h1 id="today-heading" className={s.title}>
            {title}
          </h1>
        </div>
        <Link href="/daily" className={s.timer} aria-label="New set in, see today's results">
          <span>New set in</span>
          <b>
            <Countdown />
          </b>
        </Link>
      </section>

      {daily.theme && (
        <div className={s.theme} style={{ ["--c" as string]: `var(--cat-${daily.theme})` }} data-testid="theme-banner">
          <CategoryGlyph category={daily.theme} size={16} />
          <span>
            <b>Theme Sunday.</b> All three are {categoryById(daily.theme).label}.
          </span>
        </div>
      )}

      {settled && (
        <div className={s.sum} data-testid="day-summary">
          <div className={s.sumLabel}>Daily set complete</div>
          <b className="num">{daily.total.toLocaleString("en-US")}</b>
          <span>
            points
            {dayBoard && (
              <>
                {" · "}
                <em>{ordinal(dayBoard.rank)}</em> of <span className="num">{dayBoard.players.toLocaleString("en-US")}</span> today
              </>
            )}
          </span>
        </div>
      )}

      <div className={s.deckWrap}>
        <DailyDeck slots={daily.slots} layout="stack" ranks={ranks} reveal={reveal} tough={tough?.gameId ?? null} gemGlow={gem.glow} extra={yesterday} />
        <DeckDots slots={daily.slots} nextIndex={nextIdx} />
      </div>

      <GemSocket gem={gem} shards={collected && !reveal ? 3 : shards} landed={landed} collected={collected} ready={ready} onCollect={() => setMoment(true)} left={daily.playableCount - daily.completed} />
      {week && <WeekGems days={week} />}

      {settled && (
        <div className={s.after}>
          <p className={s.back}>
            Come back in{" "}
            <b>
              <Countdown />
            </b>
          </p>
          <div className={s.afterRow}>
            <ShareDay daily={daily} />
            <Button href="/explore" variant="secondary">
              Free play
            </Button>
          </div>
        </div>
      )}

      {settled && <StayCard nudge />}

      <div className={s.notes}>
        <StreakRisk rescue={false} />
        <ReportTeaser />
      </div>

      <NewShelf variant="phone" />

      <section className={s.section} aria-labelledby="free-heading" data-testid="free-play">
        <div className={s.sectionHead}>
          <h2 id="free-heading">Free play</h2>
          <Link href="/explore">
            All {LIVE_GAMES.length} games <span aria-hidden>→</span>
          </Link>
        </div>
        <div className={s.cats}>
          {CATEGORIES.filter((c) => counts[c.id]).map((c) => (
            <Link key={c.id} href={`/categories/${c.id}`} className={s.cat} style={{ ["--c" as string]: `var(--cat-${c.id})` }}>
              <span className={s.catBtn}>
                <CategoryGlyph category={c.id} size={24} />
              </span>
              <b>{c.label.replace(" & Rhythm", "")}</b>
              <small className="num">{counts[c.id]}</small>
            </Link>
          ))}
          <button type="button" className={s.cat} onClick={playRandom} style={{ ["--c" as string]: "#8b7cf6" }}>
            <span className={s.catBtn}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden>
                <rect x="4" y="4" width="16" height="16" rx="4" />
                <circle cx="9" cy="9" r="1.3" fill="currentColor" stroke="none" />
                <circle cx="15" cy="15" r="1.3" fill="currentColor" stroke="none" />
                <circle cx="15" cy="9" r="1.3" fill="currentColor" stroke="none" />
                <circle cx="9" cy="15" r="1.3" fill="currentColor" stroke="none" />
              </svg>
            </span>
            <b>Surprise me</b>
            <small>random</small>
          </button>
          <Link href="/archive" className={s.cat} style={{ ["--c" as string]: "#a3a3ad" }}>
            <span className={s.catBtn}>
              <Icon name="daily" size={24} />
            </span>
            <b>Archive</b>
            <small>past sets</small>
          </Link>
          <Link href="/explore" className={s.cat} style={{ ["--c" as string]: "#f4f4f6" }}>
            <span className={s.catBtn} data-plain>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                <circle cx="6" cy="12" r="1.8" />
                <circle cx="12" cy="12" r="1.8" />
                <circle cx="18" cy="12" r="1.8" />
              </svg>
            </span>
            <b>All games</b>
            <small className="num">{LIVE_GAMES.length}</small>
          </Link>
        </div>
      </section>

      {moment && collected && (
        <GemMoment
          gem={gem}
          puzzle={daily.puzzle}
          flawless={collected.flawless}
          onClose={() => {
            setMoment(false);
            setFusedSeen(true);
          }}
        />
      )}
    </div>
  );
}
