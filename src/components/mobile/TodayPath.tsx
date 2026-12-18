"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { GemImage } from "@/components/gem/GemImage";
import { Countdown } from "@/components/platform/Countdown";
import { ReportTeaser } from "@/components/platform/ReportTeaser";
import { ShareDay } from "@/components/platform/ShareDay";
import { StreakRisk } from "@/components/platform/StreakRisk";
import { CategoryGlyph } from "@/components/ui/CategoryGlyph";
import { GhostIcon } from "@/components/ui/Glyphs";
import { Icon } from "@/components/ui/Icon";
import { LIVE_GAMES } from "@/games/registry";
import { CATEGORIES, categoryById } from "@/platform/categories";
import { todaysGem } from "@/platform/gems";
import { useResults } from "@/platform/hooks";
import { toughestToday } from "@/platform/league";
import type { DailySlotView } from "@/platform/useDaily";
import { useDaily } from "@/platform/useDaily";
import s from "./TodayPath.module.css";

const weekday = (key: string) => new Date(`${key}T12:00:00`).toLocaleDateString("en-US", { weekday: "long" });

/** Where each step sits, in px from the centre line. A gentle zig-zag, like stepping stones. */
const OFFSETS = [8, 74, 6];

/**
 * Today on a phone: one screen, top to bottom. A banner with the set and the clock, today's three
 * as big stepping-stone buttons, and the Daygem waiting at the end of the path. Free play sits below.
 */
export function TodayPath() {
  const router = useRouter();
  const daily = useDaily();
  const results = useResults();
  const puzzle = daily?.puzzle;
  const gemInfo = useMemo(() => (puzzle ? todaysGem(results, puzzle) : null), [results, puzzle]);
  const tough = useMemo(() => (puzzle ? toughestToday(results.filter((r) => r.puzzle !== puzzle), puzzle) : null), [results, puzzle]);
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const g of LIVE_GAMES) c[g.category] = (c[g.category] ?? 0) + 1;
    return c;
  }, []);

  const playRandom = () => {
    const g = LIVE_GAMES[Math.floor(Math.random() * LIVE_GAMES.length)];
    if (g) router.push(`/play/${g.id}`);
  };

  if (!daily || !gemInfo) {
    return (
      <div className={s.wrap} aria-busy>
        <div className={`${s.banner} skeleton`} style={{ height: 92 }} />
        <div className={`skeleton ${s.skelPath}`} />
      </div>
    );
  }

  const allDone = daily.playableCount > 0 && daily.completed === daily.playableCount;
  const title = allDone ? "Today's set is done." : daily.theme ? `${categoryById(daily.theme).label} day` : "Today's three";
  const nextIdx = daily.slots.find((x) => x.state === "open")?.index;
  const { gem, collected } = gemInfo;
  const shards = collected ? 3 : Math.min(3, daily.completed);
  const left = daily.playableCount - daily.completed;

  return (
    <div className={s.wrap} data-testid="today-hero" style={{ ["--glow" as string]: gem.glow }}>
      <section className={s.banner} aria-labelledby="today-heading">
        <div className={s.bannerMain}>
          <div className={s.bannerEyebrow}>
            Daily Set <span className="num">No. {daily.puzzle}</span> · {weekday(daily.dateKey)}
          </div>
          <h1 id="today-heading" className={s.bannerTitle}>
            {title}
          </h1>
        </div>
        <Link href="/daily" className={s.bannerSide} aria-label="Today's results and how the Daily Set works">
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
            <circle cx="12" cy="13" r="8.2" fill="none" stroke="currentColor" strokeWidth="2.2" />
            <path d="M12 8.6V13l2.8 1.8M9.5 2.8h5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
          <span className={s.clock}>
            <Countdown />
          </span>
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

      <div className={s.path}>
        <i className={s.dust} aria-hidden />
        <div className={s.badges}>
          <Link href="/daily" className={s.badge} style={{ ["--b" as string]: "#8b7cf6" }}>
            <b className="num">{daily.total.toLocaleString("en-US")}</b>
            <span>pts today</span>
          </Link>
          <Link href="/daily#ghosts" className={s.badge} style={{ ["--b" as string]: "#6cc2c9" }}>
            <GhostIcon size={26} />
            <span>Duels</span>
          </Link>
        </div>

        {daily.slots.map((slot, i) => (
          <Step key={slot.index} slot={slot} x={OFFSETS[i % OFFSETS.length]!} next={slot.index === nextIdx} done={daily.completed} total={daily.playableCount} tough={!!tough && tough.gameId === slot.game?.id && slot.state === "open"} />
        ))}

        <Link href="/profile#gems" className={s.gemStep} data-testid="home-gem" data-gem={gem.id} data-collected={collected ? true : undefined}>
          <span className={s.pedestal} aria-hidden />
          <span className={s.gemArt} data-lit={shards > 0 || undefined}>
            <GemImage gem={gem} shards={shards} size={106} flawless={!!collected?.flawless} alt={`${gem.name}, ${shards} of 3 shards`} />
          </span>
          <span className={s.gemText}>
            <b>{collected ? `${gem.name} forged${collected.flawless ? ", flawless" : ""}` : `Today's ${gem.name}`}</b>
            <small>{collected ? "In your collection" : `${shards} of 3 shards · finish ${left === 1 ? "the last game" : left === 3 ? "all three" : `${left} more`}`}</small>
          </span>
          <span className={s.pips} aria-hidden>
            {[0, 1, 2].map((k) => (
              <i key={k} data-on={k < shards || undefined} />
            ))}
          </span>
        </Link>
      </div>

      <div className={s.notes}>
        <StreakRisk />
        <ReportTeaser />
        {allDone && <ShareDay daily={daily} size="sm" />}
      </div>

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
    </div>
  );
}

function Step({ slot, x, next, done, total, tough }: { slot: DailySlotView; x: number; next: boolean; done: number; total: number; tough: boolean }) {
  const g = slot.game;
  if (!g || slot.state === "locked") {
    return (
      <div className={s.step} style={{ ["--x" as string]: `${x}px` }} data-state="locked">
        <span className={s.btn}>
          <Icon name="lock" size={26} />
        </span>
        <span className={s.label}>
          <b>Coming soon</b>
        </span>
      </div>
    );
  }
  const isDone = slot.state === "done";
  const cat = categoryById(g.category);
  const mins = Math.max(1, Math.round(g.durationSec / 60));
  return (
    <Link
      href={`/play/${g.id}?mode=${isDone ? "practice" : "daily"}`}
      className={s.step}
      data-state={slot.state}
      data-next={next || undefined}
      style={{ ["--x" as string]: `${x}px`, ["--c" as string]: `var(--cat-${g.category})` }}
      data-testid={`daily-step-${g.id}`}
    >
      {next && (
        <>
          <svg className={s.ring} viewBox="0 0 100 100" aria-hidden>
            {Array.from({ length: total }, (_, k) => {
              const gap = 14;
              const span = 360 / total - gap;
              const a0 = -90 + k * (360 / total) + gap / 2;
              const a1 = a0 + span;
              const p = (a: number) => `${50 + 46 * Math.cos((a * Math.PI) / 180)} ${50 + 46 * Math.sin((a * Math.PI) / 180)}`;
              return <path key={k} d={`M${p(a0)} A46 46 0 0 1 ${p(a1)}`} data-on={k < done || undefined} />;
            })}
          </svg>
          <span className={s.bubble} aria-hidden>
            {done === 0 ? "Start" : "Next"}
          </span>
        </>
      )}
      <span className={s.btn}>
        {isDone ? (
          <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden>
            <path d="m5 12.5 4.4 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : (
          <CategoryGlyph category={g.category} size={32} />
        )}
      </span>
      <span className={s.label}>
        <b>{g.title}</b>
        <small>
          {isDone ? (
            <>
              <span className="num">{slot.result?.score.toLocaleString("en-US")}</span> pts
            </>
          ) : (
            <>
              {cat.label} · ~{mins} min
            </>
          )}
        </small>
        {tough && <em className={s.tough} data-testid="toughest">Toughest today</em>}
        <span className="sr-only">{isDone ? ". Done. Play again as practice" : ". Play"}</span>
      </span>
    </Link>
  );
}
