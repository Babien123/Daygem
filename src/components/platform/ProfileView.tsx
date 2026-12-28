"use client";

import Link from "next/link";
import { useState } from "react";
import { GemImage } from "@/components/gem/GemImage";
import { StrengthBars } from "@/components/mobile/StrengthBars";
import { StayCard } from "@/components/app/StayCard";
import { usePhone } from "@/components/mobile/usePhone";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CategoryGlyph } from "@/components/ui/CategoryGlyph";
import { EmptyState } from "@/components/ui/EmptyState";
import { AchievementBadge } from "@/components/ui/Glyphs";
import { Stat } from "@/components/ui/Stat";
import { CATALOG, LIVE_GAMES } from "@/games/registry";
import { type Achievement, closestLocked, FLAWLESS_AT, perfectRuns, SEASON_BADGE_AT } from "@/platform/achievements";
import { usePlayer, useResults, useToday } from "@/platform/hooks";
import { TIERS } from "@/platform/league";
import { NAME_NOT_ALLOWED, setName } from "@/platform/player";
import { bestScore, resultsStore } from "@/platform/results-store";
import { daysLeft, seasonByNumber } from "@/platform/seasons";
import { CATEGORIES, categoryColor } from "@/platform/categories";
import { shareLink } from "@/platform/config";
import { gemCollection, todaysGem } from "@/platform/gems";
import { playerCardBlob } from "@/platform/player-card-image";
import { ordinal } from "@/platform/rank";
import { fmt } from "@/platform/share";
import { useAchievements, useLeague, useStreak } from "@/platform/useSocial";
import { SERVER_SYNC } from "@/platform/server-sync";
import { AccountCard } from "./AccountCard";
import { GemCollection } from "./GemCollection";
import { PlayCalendar } from "./PlayCalendar";
import { StreakCard } from "./StreakCard";
import { ShareSheet } from "./ShareSheet";
import { StrengthRadar, strengths } from "./StrengthRadar";
import s from "./ProfileView.module.css";

/** The medals of the milestones that never end. */
const GOLD = "#f0b030";

export function ProfileView() {
  const today = useToday();
  const results = useResults();
  const player = usePlayer();
  const league = useLeague();
  const ach = useAchievements();
  const streak = useStreak();
  const [confirmClear, setConfirmClear] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [nameErr, setNameErr] = useState(false);
  const [allRecords, setAllRecords] = useState(false);
  const phone = usePhone();
  const [sharing, setSharing] = useState(false);

  if (!today || !ach || !streak) return <div className={`skeleton ${s.sk}`} />;

  const dailies = results.filter((r) => r.mode === "daily");
  const puzzles = new Set(dailies.map((r) => r.puzzle));
  const bestDaily = Math.max(0, ...[...puzzles].map((p) => dailies.filter((r) => r.puzzle === p).reduce((a, r) => a + r.score, 0)));
  const recent = [...results].reverse();
  const title = (id: string) => CATALOG.find((g) => g.id === id)?.title ?? id;
  const { season, seasonal, permanent } = ach;
  const seasonDone = seasonal.filter((a) => a.done).length;
  const left = daysLeft(season, today.dateKey);
  const records = LIVE_GAMES.map((g) => ({ g, best: bestScore(results.filter((r) => r.mode !== "ghost"), g.id), plays: results.filter((r) => r.gameId === g.id).length }));
  const played = records.filter((r) => r.best !== null).sort((a, b) => b.plays - a.plays);
  const notPlayed = records.length - played.length;
  const perfect = perfectRuns(results);
  const perfectGames = new Set(perfect.map((r) => r.gameId));
  const past = season.number > 1 ? Array.from({ length: season.number - 1 }, (_, i) => seasonByNumber(i + 1)) : [];

  const all = [...seasonal, ...permanent];
  const achDone = all.filter((a) => a.done).length;
  const RECORDS = phone ? 5 : 10;
  const gems = gemCollection(results);
  const latest = gems.all[gems.all.length - 1];
  const heroGem = latest?.gem ?? todaysGem(results, today.puzzle).gem;

  const nameField = (
    <>
      <input
        className={s.nameInput}
        value={draft ?? player.name}
        placeholder="Guest player"
        aria-label="Display name"
        maxLength={18}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          if (draft !== null) setNameErr(!setName(draft));
          setDraft(null);
        }}
        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        data-testid="profile-name"
      />
      {nameErr && <div className={s.nameErr}>{NAME_NOT_ALLOWED}</div>}
    </>
  );
  const chips = (
    <>
            {league && !phone && (
              <Link href="/leagues" className={s.tierLink}>
                {TIERS[league.tier]} league{league.you.daysPlayed ? ` · #${league.you.rank}` : ""}
              </Link>
            )}
            <Link href="/leagues?tab=friends" className={s.tierLink}>
              {player.friends.length} {player.friends.length === 1 ? "friend" : "friends"}
            </Link>
            {perfect.length > 0 && (
              <a
                href="#ach-flawless"
                className={s.perfectBadge}
                data-testid="perfect-badge"
                data-earned={perfect.length >= FLAWLESS_AT || undefined}
                title={`${perfect.length} ${perfect.length === 1 ? "game" : "games"} without a single miss, in ${perfectGames.size} ${perfectGames.size === 1 ? "game" : "different games"}`}
              >
                <Sparkle /> Perfect <span className="num">× {perfect.length}</span>
              </a>
            )}
            <button type="button" className={`${s.tierLink} ${s.shareChip}`} onClick={() => setSharing(true)} data-testid="share-player-card">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
              </svg>
              Share card
            </button>
    </>
  );

  const leagueLine = league ? `${TIERS[league.tier]} league${league.you.daysPlayed ? ` · ${ordinal(league.you.rank)}` : ""}` : null;
  const link = shareLink("/");
  const drawCard = () => {
    const st = strengths(results);
    return playerCardBlob({
      name: player.name,
      league: leagueLine,
      gem: heroGem,
      hasGem: !!latest,
      stats: [
        { label: puzzles.size === 1 ? "Day played" : "Days played", value: String(puzzles.size) },
        { label: "Best day", value: bestDaily.toLocaleString("en-US") },
        { label: "Games", value: String(results.length) },
        { label: "Badges", value: `${achDone}/${all.length}` },
      ],
      streak: streak.current,
      shelf: gems.counts.map(({ gem, count }) => ({ gem, count })),
      strengths: CATEGORIES.filter((c) => st.has(c.id))
        .map((c) => ({ label: c.label, value: st.get(c.id)!.value, color: categoryColor(c.id) }))
        .sort((a, b) => b.value - a.value),
      link,
    });
  };
  const cardText = [
    `${player.name || "My"}${player.name ? "'s" : ""} Daygem player card`,
    [streak.current > 0 ? `${streak.current} day streak` : null, `${gems.total} ${gems.total === 1 ? "Daygem" : "Daygems"}`, bestDaily > 0 ? `best day ${bestDaily.toLocaleString("en-US")}` : null].filter(Boolean).join(" · "),
    link ? `Can you beat me? ${link}` : "Can you beat me?",
  ].join("\n");

  return (
    <div className={s.wrap} data-phone={phone || undefined} data-testid="profile">
      {phone ? (
        <>
          <header className={`${s.hero} glint`} style={{ ["--glow" as string]: heroGem.glow }} data-testid="you-hero">
            <h1 className="sr-only">Your profile</h1>
            <div className={s.heroTop}>
              <div className={s.avatar} aria-hidden>
                {player.name ? <span className={s.initial}>{player.name.slice(0, 1).toUpperCase()}</span> : <Icon />}
              </div>
              <div className={s.who}>
                {nameField}
                {league ? (
                  <Link href="/leagues" className={s.heroLine}>
                    <b>{TIERS[league.tier]} league</b>
                    {league.you.daysPlayed ? <> · {ordinal(league.you.rank)}</> : null} <span aria-hidden>›</span>
                  </Link>
                ) : (
                  <div className={s.heroLine}>Playing on this device</div>
                )}
              </div>
              <a href="#gems" className={s.heroGem} aria-label={latest ? `Your latest Daygem: ${heroGem.name}` : "Your Daygems"}>
                <GemImage gem={heroGem} shards={latest ? 3 : 0} size={76} flawless={latest?.flawless} />
              </a>
            </div>
            <div className={s.sub}>{chips}</div>
            <dl className={s.heroStats}>
              <div>
                <dd className="num">{puzzles.size}</dd>
                <dt>{puzzles.size === 1 ? "Day played" : "Days played"}</dt>
              </div>
              <div>
                <dd className="num">{bestDaily.toLocaleString("en-US")}</dd>
                <dt>Best day</dt>
              </div>
              <div>
                <dd className="num">{results.length}</dd>
                <dt>Games</dt>
              </div>
              <div>
                <dd className="num">
                  {achDone}
                  <small>/{all.length}</small>
                </dd>
                <dt>Badges</dt>
              </div>
            </dl>
          </header>
          <StreakCard compact />
        </>
      ) : (
        <>
      <header className={s.head}>
        <h1 className="sr-only">Your profile</h1>
        <div className={s.avatar} aria-hidden>
          {player.name ? <span className={s.initial}>{player.name.slice(0, 1).toUpperCase()}</span> : <Icon />}
        </div>
        <div className={s.who}>
          {nameField}
          <div className={s.sub}>
            <Badge tone="neutral">Playing on this device</Badge>
            {chips}
          </div>
        </div>
      </header>

      <div className={s.top}>
        <StreakCard />
        <div className={s.stats}>
          <Stat label="Daily Sets" value={puzzles.size} hint="days played" />
          <Stat label="Best day" value={bestDaily.toLocaleString("en-US")} hint="Daily Set total" />
          <Stat label="Games played" value={results.length} hint="all modes" />
          <Stat label="Achievements" value={achDone} hint={`of ${all.length}`} />
        </div>
      </div>
        </>
      )}

      {SERVER_SYNC && <AccountCard />}
      <StayCard />

      <section className={s.section} id="gems" data-hue="blue">
        <h2 className={s.h2}>Your Daygems</h2>
        <GemCollection results={results} today={today.puzzle} />
      </section>

      <div className={s.duo}>
        <section className={s.section} data-hue="teal">
          <h2 className={s.h2}>Your strengths</h2>
          {phone ? <StrengthBars results={results} /> : <StrengthRadar results={results} />}
        </section>
        {/* On a phone the streak week and the month's display case already show your days. */}
        {!phone && (
          <section className={s.section} data-hue="green">
            <h2 className={s.h2}>Days played</h2>
            <PlayCalendar results={results} today={today.puzzle} streak={streak} />
          </section>
        )}
      </div>

      {closestLocked([...seasonal, ...permanent]).length > 0 && (
        <section className={s.section} data-testid="almost" data-hue="pink">
          <h2 className={s.h2}>Almost there</h2>
          <div className={s.achGrid}>
            {closestLocked([...seasonal, ...permanent]).map((a) => (
              <AchievementTile key={a.id} a={a} color={a.season ? season.color : GOLD} />
            ))}
          </div>
        </section>
      )}

      <section className={s.section} id="achievements" data-hue="teal">
        <div className={s.season} style={{ ["--season" as string]: season.color }} data-testid="season">
          <div className={s.seasonHead}>
            <div>
              <div className="eyebrow">
                Season {season.number} · {season.monthLabel}
              </div>
              <h2 className={s.seasonName}>{season.name}</h2>
              <p className={s.seasonSub}>
                {left} {left === 1 ? "day" : "days"} left. Earn {SEASON_BADGE_AT} of these {seasonal.length} for the {season.name} badge. A new season with new achievements starts every month.
              </p>
            </div>
            <div className={s.seasonBadge} data-earned={seasonDone >= SEASON_BADGE_AT || undefined}>
              <SeasonEmblem color={season.color} n={season.number} earned={seasonDone >= SEASON_BADGE_AT} />
              <span className="num">
                {Math.min(seasonDone, SEASON_BADGE_AT)}/{SEASON_BADGE_AT}
              </span>
            </div>
          </div>
          <div className={s.achGrid}>
            {seasonal.map((a) => (
              <AchievementTile key={a.id} a={a} color={season.color} />
            ))}
          </div>
        </div>
      </section>

      <section className={s.section} data-hue="violet">
        <div className={s.recHead}>
          <h2 className={s.h2}>Milestones</h2>
          {phone && (
            <span className={s.muted}>
              {permanent.filter((a) => a.done).length} of {permanent.length}
            </span>
          )}
        </div>
        <div className={s.achGrid}>
          {permanent.map((a) => (
            <AchievementTile key={a.id} a={a} color={GOLD} />
          ))}
        </div>
        {past.length > 0 && (
          <div className={s.pastSeasons}>
            {past.map((p) => (
              <span key={p.number} className={s.pastSeason}>
                <SeasonEmblem color={p.color} n={p.number} earned={false} size={28} /> {p.name}
              </span>
            ))}
          </div>
        )}
      </section>

      <section className={s.section} data-hue="blue">
        <div className={s.recHead}>
          <h2 className={s.h2}>Personal records</h2>
          <span className={s.muted}>
            {played.length} of {records.length} games played
          </span>
        </div>
        {played.length === 0 ? (
          <p className={s.muted}>Your best score in each game will collect here.</p>
        ) : (
          <div className={s.records}>
            {(allRecords ? played : played.slice(0, RECORDS)).map(({ g, best, plays }) => (
              <Link key={g.id} href={`/play/${g.id}?mode=practice`} className={s.record}>
                <CategoryGlyph category={g.category} size={16} />
                <span className={s.recName}>
                  {g.title}
                  {perfectGames.has(g.id) && (
                    <span className={s.recPerfect} title="You've had a perfect run in this game">
                      <Sparkle /> <span className="sr-only">Perfect run</span>
                    </span>
                  )}
                </span>
                <span className={s.recPlays}>
                  {plays} {plays === 1 ? "play" : "plays"}
                </span>
                <span className="num">{fmt(best!)}</span>
              </Link>
            ))}
          </div>
        )}
        {played.length > RECORDS && (
          <button type="button" className={s.more} onClick={() => setAllRecords((v) => !v)}>
            {allRecords ? "Show fewer" : `Show all ${played.length}`}
          </button>
        )}
        {notPlayed > 0 && played.length > 0 && (
          <p className={s.muted}>
            {notPlayed} games still to try. <Link href="/explore">Explore</Link>
          </p>
        )}
      </section>

      <section className={s.section} data-hue="orchid">
        <h2 className={s.h2}>Recent games</h2>
        {recent.length === 0 ? (
          <EmptyState
            title="No games yet"
            body="Your results, records and streaks will collect here as you play."
            action={
              <Button href="/daily" variant="accent">
                Play today&apos;s set
              </Button>
            }
          />
        ) : (
          <div className={s.history}>
            {recent.slice(0, phone ? 5 : 8).map((r) => (
              <div key={r.finishedAt + r.gameId} className={s.hrow}>
                <span className={s.hname}>
                  {title(r.gameId)}
                  {r.perfect && (
                    <span className={s.hPerfect} data-testid="recent-perfect">
                      <Sparkle /> Perfect
                    </span>
                  )}
                </span>
                {r.mode === "daily" ? (
                  <Badge tone="accent">No. {r.puzzle}</Badge>
                ) : r.mode === "ghost" ? (
                  <Badge tone={r.ghost && r.score > r.ghost.score ? "success" : "neutral"}>Duel {r.ghost && r.score > r.ghost.score ? "won" : "lost"}</Badge>
                ) : (
                  <Badge tone="neutral">Free play{r.difficulty && r.difficulty !== "normal" ? ` · ${r.difficulty}` : ""}</Badge>
                )}
                <span className={`${s.hdate} num`}>{new Date(r.finishedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</span>
                <span className={`${s.hscore} num`}>{fmt(r.score)}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {sharing && <ShareSheet text={cardText} draw={drawCard} fileName="daygem-player-card" heading="Share your player card" alt="Your player card" hint="The picture shows your name, league, gems and numbers." onClose={() => setSharing(false)} />}

      {results.length > 0 && (
        <div className={s.danger}>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (confirmClear) {
                resultsStore.clear();
                setConfirmClear(false);
              } else setConfirmClear(true);
            }}
            onBlur={() => setConfirmClear(false)}
          >
            {confirmClear ? "Tap again to delete all local results" : "Clear local results"}
          </Button>
        </div>
      )}
    </div>
  );
}

function Sparkle() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 1.5c.8 5.6 3.4 8.2 9 9-5.6.8-8.2 3.4-9 9-.8-5.6-3.4-8.2-9-9 5.6-.8 8.2-3.4 9-9Z" />
    </svg>
  );
}

function Icon() {
  return (
    <svg width="28" height="28" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
      <circle cx="10" cy="7" r="3.2" />
      <path d="M3.8 16.8c1.1-2.9 3.3-4.3 6.2-4.3s5.1 1.4 6.2 4.3" />
    </svg>
  );
}

function AchievementTile({ a, color }: { a: Achievement; color: string }) {
  return (
    <div className={s.ach} data-done={a.done || undefined} data-testid={`ach-${a.id}`} id={a.id === "flawless" ? "ach-flawless" : undefined}>
      <AchievementBadge glyph={a.glyph} color={color} done={a.done} />
      <div className={s.achText}>
        <span className={s.achTitle}>{a.title}</span>
        <span className={s.achDesc}>{a.description}</span>
        {!a.done && a.goal > 1 && a.progress > 0 && (
          <span className={s.achToGo}>
            {a.goal - a.progress} to go
          </span>
        )}
        {a.goal > 1 && (
          <span className={s.achBar} aria-hidden>
            <span style={{ width: `${(a.progress / a.goal) * 100}%`, background: a.done ? color : undefined }} />
          </span>
        )}
      </div>
      <span className={`${s.achCount} num`}>{a.done ? "✓" : a.goal > 1 ? `${a.progress}/${a.goal}` : ""}</span>
    </div>
  );
}

function SeasonEmblem({ color, n, earned, size = 64 }: { color: string; n: number; earned: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <defs>
        <radialGradient id={`se-${n}-${earned}`} cx="50%" cy="35%" r="70%">
          <stop offset="0" stopColor={earned ? color : "var(--p-hi)"} />
          <stop offset="1" stopColor={earned ? color : "var(--p-lo)"} stopOpacity={earned ? 0.45 : 1} />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="29" fill={`url(#se-${n}-${earned})`} stroke={earned ? color : "rgb(var(--p-tint))"} strokeOpacity={earned ? 1 : 0.7} strokeWidth="2" />
      <circle cx="32" cy="32" r="22" fill="none" stroke={earned ? "rgba(255,255,255,0.45)" : color} strokeOpacity={earned ? 1 : 0.25} strokeDasharray="2 4" />
      <text x="32" y="39" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="800" fontSize="20" fill={earned ? "#0d0d10" : "#fff"}>
        S{n}
      </text>
    </svg>
  );
}
