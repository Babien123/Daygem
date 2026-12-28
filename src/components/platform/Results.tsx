"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { GemForge } from "@/components/gem/GemForge";
import { usePhone } from "@/components/mobile/usePhone";
import { RankView, type RankVariant } from "@/components/results/RankView";
import { type RankedRun, usePlacement } from "@/components/results/usePlacement";
import { RateGame } from "@/components/rating/RateGame";
import { Button } from "@/components/ui/Button";
import { resultsPaint, resultsRoom } from "@/components/play/palette";
import { AchievementBadge } from "@/components/ui/Glyphs";
import { LightFace, lightHost } from "@/components/console/LightFace";
import { CIcon } from "@/components/console/icons";
import { glowSrc, Poster } from "@/components/console/Poster";
import { allAchievements } from "@/platform/achievements";
import { categoryById, categoryColor } from "@/platform/categories";
import { shareLink } from "@/platform/config";
import { collectedGems, gemOfDay } from "@/platform/gems";
import { usePlayer, useResults, useToday } from "@/platform/hooks";
import { GROUP_SIZE, leagueState, makeReference, MOVE_ZONE, TIERS } from "@/platform/league";
import { displayName, markSeen } from "@/platform/player";
import { fmt, sharePattern, shareText } from "@/platform/share";
import { sfx } from "@/platform/sfx";
import { isInSet } from "@/platform/schedule";
import { variantOf } from "@/platform/variant";
import { MILESTONES, streakInfo } from "@/platform/streak";
import { streakMoment } from "@/platform/streak-moment";
import { tipFor } from "@/platform/tips";
import type { DifficultyId, GameResult, PlayableGame } from "@/platform/types";
import { useDaily } from "@/platform/useDaily";
import { useLeague } from "@/platform/useSocial";
import { betterThanPercent, friendMarks, nextPlaceLine, type Placement } from "@/platform/rank";
import { gemMoment, markSeenOnce, seenList } from "@/platform/seen";
import { SERVER_SYNC } from "@/platform/server-sync";
import { DuelReplay, ownTimeline } from "./DuelReplay";
import { RangeTabs } from "./GameBoard";
import { NameForm } from "./NameForm";
import { RecordLight } from "./RecordLight";
import { ScoreCountUp } from "./ScoreCountUp";
import { ShareSheet } from "./ShareSheet";
import { StreakCelebration } from "./StreakCelebration";
import { StreakFlare } from "./StreakFlare";
import rank from "@/components/results/RankView.module.css";
import s from "./Results.module.css";

const sameDifficulty = (r: GameResult, d: DifficultyId, t?: string) => (r.difficulty ?? "normal") === d && (r.theme ?? null) === (t ?? null);

const GemMoment = dynamic(() => import("@/components/gem/GemMoment").then((m) => m.GemMoment), { ssr: false });

/** "Play again", with the next place under it when it is within reach. The button keeps its height either way. */
function AgainText({ label, dare }: { label: string; dare: string | null }) {
  if (!dare) return <>{label}</>;
  return (
    <span className={s.againText}>
      {label}
      <span className="sr-only">, </span>
      <small className="num" data-testid="again-dare">{dare}</small>
    </span>
  );
}

export function Results({ game, result, previousBest, day, onAgain, onSettings, variant = "neighbours" }: { game: PlayableGame; result: GameResult; previousBest: number | null; /** The day the run counts for (a puzzle number). */ day?: number; onAgain: () => void; /** Back to the start screen, for games with a difficulty or theme to pick. */ onSettings?: () => void; /** Which picture sits under the place (see RankView). */ variant?: RankVariant }) {
  const [sharing, setSharing] = useState(false);
  const results = useResults();
  const player = usePlayer();
  const liveLeague = useLeague();
  const today = useToday();
  const daily = useDaily();
  const phone = usePhone();
  const isBest = previousBest !== null && result.score > previousBest && result.score > 0;
  const correct = result.rounds.filter((r) => r.points > 0).length;
  const quality = result.rounds.length ? result.rounds.reduce((a, r) => a + r.quality, 0) / result.rounds.length : 0;
  const won = result.ghost ? result.score > result.ghost.score : null;
  const cat = categoryById(game.category);

  // The Play button is gone by now; move focus here so keyboard and screen reader users land on the result.
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The game may have left the page scrolled down; the result starts from its top.
    window.scrollTo(0, 0);
    root.current?.focus({ preventScroll: true });
  }, []);

  // The bar at the top takes the room's colour while the result is up.
  const room = resultsRoom(game.id, game.category);
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.dataset.room = "";
    html.style.setProperty("--bar", room.mid);
    return () => {
      delete html.dataset.room;
      html.style.removeProperty("--bar");
    };
  }, [room]);

  // A tap anywhere (not on a control) jumps every reveal to its end state.
  const [skip, setSkip] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => {
      sfx.finish(result.ghost ? (won ? Math.max(quality, 0.8) : Math.min(quality, 0.2)) : quality);
      if (isBest) sfx.sparkle();
    }, 950);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);

  // Achievements that this game unlocked (shown once, then marked as seen).
  const unlockedRef = useRef<{ id: string; title: string; glyph: Parameters<typeof AchievementBadge>[0]["glyph"]; color: string }[] | null>(null);
  if (unlockedRef.current === null && today) {
    const all = allAchievements({ results, today: today.puzzle, todayKey: today.dateKey, player, league: null });
    const seen = new Set(player.seen);
    const color = all.season.color;
    unlockedRef.current = [...all.seasonal, ...all.permanent].filter((a) => a.done && !seen.has(a.id)).map((a) => ({ id: a.id, title: a.title, glyph: a.glyph, color: a.season ? color : "#cfcfd8" }));
  }
  useEffect(() => {
    if (unlockedRef.current?.length) markSeen(unlockedRef.current.map((a) => a.id));
  }, []);
  const unlocked = unlockedRef.current ?? [];

  // How it compares: your usual score, your league's players on the same daily, your own earlier runs.
  const compare = useMemo(() => {
    if (!today) return null;
    const others = results.filter((r) => r.finishedAt !== result.finishedAt || r.gameId !== result.gameId);
    const usual = makeReference(others.filter((r) => r.finishedAt < result.finishedAt))(game.id, today.puzzle + 1);
    const hasHistory = others.some((r) => r.gameId === game.id && r.mode !== "ghost" && sameDifficulty(r, result.difficulty ?? "normal", result.theme));
    let league: { beaten: number; played: number } | null = null;
    if (result.mode === "daily") {
      const st = liveLeague ?? leagueState(results, displayName(player), today.puzzle);
      const scores = st.rows.filter((r) => r.member.kind !== "you").map((r) => r.member.score(today.puzzle, game.id)).filter((x): x is number => x !== null);
      league = { beaten: scores.filter((x) => x < result.score).length, played: scores.length };
    }
    let runs: { rank: number; of: number } | null = null;
    if (result.mode === "practice") {
      const mine = others.filter((r) => r.gameId === game.id && r.mode !== "ghost" && sameDifficulty(r, result.difficulty ?? "normal", result.theme)).map((r) => r.score);
      runs = { rank: 1 + mine.filter((x) => x > result.score).length, of: mine.length + 1 };
    }
    return { usual: hasHistory ? usual : null, league, runs };
    // Today arrives a moment after the first render; results are read once it's there.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, today?.puzzle, liveLeague]);

  // The place, from the best source there is: today's real board, else the league, else your own runs.
  const localPlacement: Placement | null = useMemo(() => {
    if (result.rescue && today) {
      const without = streakInfo(results.filter((r) => r !== result), today.puzzle);
      return { kind: "streak", saved: without.rescue?.kind === "frozen" ? "freeze" : "streak", days: streakInfo(results, today.puzzle).current };
    }
    if (result.ghost) return { kind: "ghost", name: result.ghost.name, margin: result.score - result.ghost.score };
    if (compare?.league && compare.league.played > 0) return { kind: "league", rank: compare.league.played - compare.league.beaten + 1, players: compare.league.played + 1 };
    if (compare?.runs) return { kind: "runs", rank: compare.runs.rank, runs: compare.runs.of };
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compare, result, today?.puzzle]);
  const dailyKey = useMemo(() => (result.mode === "daily" && result.puzzle !== undefined ? { gameId: result.gameId, puzzle: result.puzzle } : null), [result]);
  const ranked = useMemo<RankedRun | null>(() => {
    if (result.mode === "ghost" || day === undefined) return null;
    const v = variantOf(game, { difficulty: result.difficulty, theme: result.theme }) ?? "";
    return { seed: result.seed, gameId: game.id, variant: v, puzzle: day, daily: v === "" && isInSet(day, game.id) };
  }, [result, day, game]);
  const { placement, day: todays, waiting, loading, range, choose, refresh, heldBack } = usePlacement(ranked, localPlacement);
  const heldNote = heldBack === "review" ? "This score is being checked before it goes on the leaderboard." : heldBack ? "This run couldn't be verified, so it isn't on the leaderboard." : null;
  // Friends who played the same daily, from their friend codes.
  const friends = useMemo(() => (dailyKey ? friendMarks(player.friends, dailyKey.puzzle, dailyKey.gameId, result.score) : []), [dailyKey, player.friends, result.score]);

  const vs = (() => {
    const parts: string[] = [];
    if (compare?.usual) {
      const d = Math.round(((result.score - compare.usual) / compare.usual) * 100);
      if (d !== 0) parts.push(`${d > 0 ? "+" : ""}${d}% on my usual`);
    }
    if (todays && todays.players >= 20 && todays.score === result.score) parts.push(`better than ${betterThanPercent(todays.rank, todays.players)}% of today's players`);
    else if (compare?.league && compare.league.played >= 3) parts.push(`better than ${Math.round((100 * compare.league.beaten) / compare.league.played)}% of my league`);
    return parts.length ? parts.join(" · ") : null;
  })();
  const link = shareLink(result.mode === "daily" ? "/daily" : `/play/${game.id}`);
  const text = shareText({ gameTitle: game.title, puzzle: result.mode === "practice" ? undefined : result.puzzle, score: result.score, rounds: result.rounds, ghost: result.ghost, vs, link });
  const tip = useMemo(() => tipFor(game.id, game.category, result.score + result.rounds.length), [game.id, game.category, result]);
  const tone = won === true || isBest || quality >= 0.9 ? "top" : won === false || quality < 0.25 ? "low" : quality >= 0.5 ? "good" : "ok";

  const streak = today && (result.mode === "daily" || result.rescue) ? streakInfo(results, today.puzzle) : null;
  const firstToday = !!today && result.mode === "daily" && !result.replay && results.filter((r) => r.mode === "daily" && r.puzzle === today.puzzle).length === 1;

  // League effect of this daily: where you stand now, and how far it moved you (local league only:
  // the server's table has no "before").
  const leagueLine = useMemo(() => {
    if (result.mode !== "daily" || !liveLeague || !today) return null;
    const now = liveLeague.you.rank;
    let delta: number | null = null;
    if (!SERVER_SYNC) {
      const before = leagueState(results.filter((r) => r.finishedAt !== result.finishedAt || r.gameId !== result.gameId), displayName(player), today.puzzle).you.rank;
      delta = before - now;
    }
    const zone = now <= MOVE_ZONE ? "up" : now > liveLeague.rows.length - MOVE_ZONE && liveLeague.rows.length >= GROUP_SIZE ? "down" : null;
    return { now, delta, tier: TIERS[liveLeague.tier] ?? "", zone, toZone: zone ? null : now - MOVE_ZONE };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveLeague, result, today?.puzzle]);

  // The Daygem: each daily adds a shard; this game finished the set if the gem is now collected.
  const isTodaysDaily = result.mode === "daily" && !!daily && result.puzzle === daily.puzzle;
  const gemEarned = useMemo(() => {
    if (result.mode !== "daily" || !result.puzzle || result.replay) return null;
    const c = collectedGems(results).find((x) => x.puzzle === result.puzzle);
    const last = results.filter((r) => r.mode === "daily" && r.puzzle === result.puzzle).every((r) => r.finishedAt <= result.finishedAt);
    return c && last ? c : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);
  // Frozen when the screen opens, so the animation doesn't restart as stores update.
  const forgeInfo = useMemo(() => {
    if (!isTodaysDaily || !daily) return null;
    const shards = Math.min(3, daily.completed);
    const next = daily.slots.find((x) => x.state === "open" && x.game);
    // Each shard's entrance (and the fusing of the gem) plays once, ever.
    const moment = gemMoment(shards, seenList(daily.puzzle));
    if (moment === "shard") markSeenOnce(daily.puzzle, "shard", shards);
    return { gem: gemOfDay(daily.puzzle), shards, moment, next: next?.game ?? null, nextNo: next ? next.index + 1 : 0, total: daily.playableCount };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTodaysDaily, daily?.puzzle]);
  const [locked, setLocked] = useState(false);
  const [forged, setForged] = useState(false);
  // Phones give the fusing gem the whole screen; wider screens play it in the side column.
  const [momentOpen, setMomentOpen] = useState(false);
  const fuseOnPhone = forgeInfo?.moment === "fuse" && phone;
  useEffect(() => {
    if (!forgeInfo) return;
    if (forgeInfo.moment === null) {
      setLocked(true);
      setForged(forgeInfo.shards === 3);
      return;
    }
    // Safety net: the words never wait on the 3D (slow devices, no WebGL).
    const a = window.setTimeout(() => setLocked(true), 2000 + 2400);
    const b = forgeInfo.moment === "fuse" ? window.setTimeout(() => setForged(true), 2000 + 4200) : 0;
    const c = fuseOnPhone ? window.setTimeout(() => setMomentOpen(true), 2000) : 0;
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
      window.clearTimeout(c);
    };
  }, [forgeInfo, fuseOnPhone]);
  useEffect(() => {
    if (forgeInfo?.moment === "fuse" && !phone && daily) markSeenOnce(daily.puzzle, "fused", 3);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [forgeInfo, phone]);

  // The streak line counts up from yesterday's number when its flame catches.
  const [grown, setGrown] = useState(false);
  const before = useMemo(() => {
    if (!today || !(firstToday || result.rescue)) return null;
    return streakInfo(results.filter((r) => r.finishedAt !== result.finishedAt || r.gameId !== result.gameId), today.puzzle).current;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, today?.puzzle]);
  // The top bar waits for the sparks before it counts up.
  useLayoutEffect(() => {
    if (before === null) return;
    streakMoment.hold(before);
    return () => streakMoment.end();
  }, [before]);
  const milestone = streak && (firstToday || result.rescue) && (MILESTONES as readonly number[]).includes(streak.current) ? streak.current : null;
  const [celebrate, setCelebrate] = useState(false);
  const celebrated = useRef(false);
  useEffect(() => {
    if (milestone === null || celebrated.current || momentOpen) return;
    // Let the place and the gem have their moment first. Marked only when it fires: a re-run of this
    // effect (today's set arriving a moment later) cancels the timer and must be able to start it again.
    const id = window.setTimeout(() => {
      celebrated.current = true;
      setCelebrate(true);
    }, forgeInfo?.moment === "fuse" ? 6200 : result.rescue ? 4600 : 4200);
    return () => window.clearTimeout(id);
  }, [milestone, forgeInfo, momentOpen, result.rescue]);

  const themeName = result.theme ? (game.themes?.find((t) => t.id === result.theme)?.label ?? result.theme) : undefined;
  const card = {
    eyebrow: result.mode === "practice" ? `Free play${themeName ? ` · ${themeName}` : ""}` : `No. ${result.puzzle}`,
    title: game.title,
    badge: result.ghost ? (won ? `Beat ${result.ghost.name}` : `Ghost duel vs ${result.ghost.name}`) : isBest ? "Personal best" : result.difficulty && result.difficulty !== "normal" ? `${result.difficulty[0]!.toUpperCase()}${result.difficulty.slice(1)}` : undefined,
    rows: [{ title: `${correct}/${result.rounds.length} rounds`, color: categoryColor(game.category), rounds: result.rounds, score: result.score }],
    total: result.score,
    streak: streak?.current ?? 0,
    footer: result.mode === "daily" && !result.replay ? "Same puzzle for everyone today." : undefined,
    vs,
    link,
    hook: result.ghost && won ? "Your turn. Beat my ghost." : "Can you beat me?",
    // A run below your best has no place of its own.
    place: placement && placement.kind !== "ghost" && placement.kind !== "streak" && (placement.kind !== "today" || placement.score === result.score) ? { placement, title: game.title, score: result.score } : undefined,
  };

  // Finished runs of this game, this one included (for the rating card).
  const plays = results.filter((r) => r.gameId === game.id).length;
  const hasNext = !!forgeInfo?.next && !gemEarned;
  const dare = result.mode === "ghost" ? null : nextPlaceLine(placement, result.score);
  const shardsLeft = forgeInfo ? 3 - forgeInfo.shards : 0;

  return (
    <div
      className={s.results}
      ref={root}
      tabIndex={-1}
      data-tone={tone}
      data-daily={forgeInfo ? true : undefined}
      data-skip={skip || undefined}
      data-record={isBest || undefined}
      style={{ ...resultsPaint(game.id, game.category), ["--c" as string]: `var(--cat-${game.category})`, ["--glow" as string]: forgeInfo?.gem.glow ?? "#8b7cf6" }}
      data-testid="results"
      onPointerDown={(e) => {
        if (!(e.target as HTMLElement).closest("a,button,[role=dialog]")) setSkip(true);
      }}
    >
      <h1 className="sr-only">
        {game.title} finished. {fmt(result.score)} points, {correct} of {result.rounds.length} correct{isBest ? ", a personal best" : ""}.
      </h1>
      <span className={s.room} aria-hidden />
      {isBest && <RecordLight />}


      <div className={s.top}>
        <Link href={result.mode === "practice" ? "/explore" : "/"} className={s.round} aria-label={result.mode === "practice" ? "All games" : "Home"}>
          <CIcon name="back" size={22} />
        </Link>
        <span className={s.topText}>
          <b>{game.title}</b>
          <small>
            {result.mode === "daily" ? `Daily No. ${result.puzzle}` : result.rescue ? `Catch-up · No. ${result.puzzle}` : result.mode === "ghost" ? `Ghost duel · No. ${result.puzzle}` : `Free play${result.difficulty ? ` · ${result.difficulty}` : ""}${themeName ? ` · ${themeName}` : ""}`}
          </small>
        </span>
        <button type="button" className={s.round} onClick={() => setSharing(true)} aria-label="Share" data-testid="share-button">
          <CIcon name="share" size={20} />
        </button>
      </div>

      <div className={s.grid}>
        <div className={s.main}>
          <div className={s.hero} data-testid={result.ghost ? "duel-result" : placement?.kind === "today" ? "live-rank" : "rank-hero"} data-won={won || undefined}>
            {result.rescue && <StreakFlare big days={streak?.current ?? 1} delayMs={1100} skip={skip} paused={sharing || celebrate || momentOpen} onLand={streakMoment.land} />}
            <RankView placement={placement} waiting={waiting} title={game.title} score={result.score} variant={variant} skip={skip} best={isBest} friends={friends}
              note={heldNote}
              tabs={
                <div className={rank.tabs} data-busy={loading || undefined}>
                  <RangeTabs value={range} onChange={choose} busy={loading} />
                </div>
              }
              after={
                <div className={rank.name}>
                  <NameForm shownAs={placement?.kind === "today" ? placement.near?.find((r) => r.you)?.name : undefined} onSaved={refresh} />
                </div>
              }
            />
          </div>

          {result.ghost && (
            <div className={s.replay}>
              <DuelReplay
                you={ownTimeline(result.timeline, result.score, result.durationMs, result.finishedAt)}
                ghost={result.ghost.timeline}
                ghostName={result.ghost.name}
                durationMs={result.durationMs}
                ghostScore={result.ghost.score}
                yourScore={result.score}
              />
            </div>
          )}

          <section className={s.stats} aria-label="Your score">
            <div className={s.stat}>
              <b data-testid="final-score" data-score={result.score} aria-hidden>
                <ScoreCountUp value={result.score} durationMs={700} sound />
              </b>
              <span className={s.unit}>points</span>
              {isBest && <span className={s.newBest}>New best</span>}
            </div>
            <div className={s.stat}>
              <b className="num">
                {correct}
                <i>/{result.rounds.length}</i>
              </b>
              <span>correct</span>
            </div>
          </section>
          {isBest && <div className="sr-only">Personal best · was {fmt(previousBest!)}</div>}
          {placement?.kind === "runs" && placement.runs >= 4 && (
            <div className="sr-only" data-testid="percentile">
              Better than {betterThanPercent(placement.rank, placement.runs)}% of your {placement.runs - 1} earlier runs
            </div>
          )}

          {(leagueLine || (streak && firstToday && streak.current > 0)) && (
            <div className={s.lines}>
              {leagueLine && (
                <Link href="/leagues" className={s.line} data-zone={leagueLine.zone ?? undefined} data-testid="league-line">
                  {leagueLine.delta !== null && leagueLine.delta > 0 && (
                    <b className={s.up}>
                      <span aria-hidden>▲</span>
                      <span className="num">{leagueLine.delta}</span>
                      <span className="sr-only"> places up</span>
                    </b>
                  )}
                  <span>
                    {leagueLine.delta !== null && leagueLine.delta > 0 ? "now " : ""}
                    <b className="num">#{leagueLine.now}</b> in {leagueLine.tier} League
                  </span>
                  <em>{leagueLine.zone === "up" ? "Promotion zone" : leagueLine.zone === "down" ? "Relegation zone" : leagueLine.toZone !== null && leagueLine.toZone <= 5 ? `${leagueLine.toZone} from promotion` : ""}</em>
                </Link>
              )}
              {streak && firstToday && streak.current > 0 && (
                <div className={`${s.line} ${s.streakNote}`} data-testid="streak-note">
                  <StreakFlare days={streak.current} delayMs={2050} skip={skip} paused={sharing || celebrate || momentOpen} onLit={() => setGrown(true)} onLand={streakMoment.land} />
                  <span>
                    <b className="num" data-grown={grown || undefined}>{grown ? streak.current : (before ?? streak.current - 1)}</b>-day streak{streak.current === streak.best && streak.current > 1 && <i className={s.longest}>, your longest yet</i>}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        <div className={s.side}>
          <div className={s.poster} aria-hidden>
            <Poster id={game.id} fill eager />
          </div>
          {forgeInfo && (
            <section className={s.shard} data-forged={forged || undefined} data-big={(forgeInfo.shards === 3 && !phone) || undefined} aria-label="Today's Daygem">
              <div className={s.shardArt}>
                <GemForge
                  gem={forgeInfo.gem}
                  shards={forgeInfo.shards}
                  animate={fuseOnPhone ? null : forgeInfo.moment}
                  hold={fuseOnPhone ? 1 : 0}
                  background={room.lo}
                  delayMs={2000}
                  skip={skip}
                  paused={sharing || celebrate || momentOpen}
                  label={forgeInfo.shards === 3 ? `${forgeInfo.gem.name}, all three shards together` : `${forgeInfo.gem.name}, ${forgeInfo.shards} of 3 shards`}
                  onLock={() => setLocked(true)}
                  onForged={() => setForged(true)}
                />
              </div>
              <div className={s.shardText}>
                {gemEarned ? (
                  <Link href="/profile#gems" className={s.shardTitle} data-testid="gem-earned" data-show={forged || undefined}>
                    {gemEarned.flawless ? "Flawless " : ""}
                    {gemEarned.gem.name} collected
                  </Link>
                ) : (
                  <b className={s.shardTitle}>Today&apos;s {forgeInfo.gem.name}</b>
                )}
                <small data-show={locked || undefined}>
                  {gemEarned ? (
                    <>
                      No. {daily?.puzzle} · {gemEarned.flawless ? "Flawless" : gemEarned.gem.rarity}
                    </>
                  ) : forgeInfo.shards < 3 ? (
                    <>
                      {forgeInfo.shards} of 3 shards · {forgeInfo.next ? `${forgeInfo.next.title} next` : `${shardsLeft} to go`}
                    </>
                  ) : (
                    "In your collection"
                  )}
                </small>
              </div>
              <span className={s.pips} aria-hidden>
                {[1, 2, 3].map((k) => (
                  <i key={k} data-on={(k < forgeInfo.shards || (k === forgeInfo.shards && locked)) || undefined} />
                ))}
              </span>
            </section>
          )}

          <div className={s.actions}>
            {hasNext ? (
              <Button href={`/play/${forgeInfo!.next!.id}?mode=daily`} variant="primary" size="lg" className={`${s.primary} ${s.next}`} data-testid="next-daily" aria-label={`Next: ${forgeInfo!.next!.title}, game ${forgeInfo!.nextNo} of ${forgeInfo!.total}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- the next game's own light, as the button's colour */}
                <img className={s.nextGlow} src={glowSrc(forgeInfo!.next!.id)} alt="" aria-hidden draggable={false} />
                <span className={s.nextTile} aria-hidden>
                  <Poster id={forgeInfo!.next!.id} fill eager />
                </span>
                <span className={s.nextText} data-space-play="">
                  <span className={s.of} aria-hidden>
                    Next daily · {forgeInfo!.nextNo} of {forgeInfo!.total}
                  </span>
                  <span className={s.nextTitle}>{forgeInfo!.next!.title}</span>
                </span>
                <span className={s.nextGo} aria-hidden>
                  Play <CIcon name="chev" size={18} />
                </span>
              </Button>
            ) : result.rescue ? (
              <Button href="/" variant="primary" size="lg" className={`${s.primary} ${lightHost}`}>
                <LightFace>
                  {streak?.playedToday ? "Back to today" : "Play today's three"}
                </LightFace>
              </Button>
            ) : (
              <Button variant="primary" size="lg" className={`${s.primary} ${lightHost}`} onClick={onAgain}>
                <LightFace>
                  <AgainText label={result.mode === "ghost" ? "Rematch" : "Play again"} dare={dare} /> <CIcon name="again" size={24} />
                </LightFace>
              </Button>
            )}
            <div className={s.secondary}>
              {result.mode === "daily" ? (
                hasNext ? (
                  <Button onClick={onAgain} variant="secondary" size="lg" className={lightHost}>
                    <LightFace quiet>
                      <AgainText label="Play again" dare={dare} /> <CIcon name="again" size={20} />
                    </LightFace>
                  </Button>
                ) : (
                  <Button href="/" variant="secondary" size="lg">
                    Back to today
                  </Button>
                )
              ) : result.rescue ? (
                <Button href="/" variant="secondary" size="lg">
                  Home
                </Button>
              ) : result.mode === "ghost" ? (
                <Button href="/daily#ghosts" variant="secondary" size="lg">
                  Other duels
                </Button>
              ) : (
                <Button href={`/categories/${game.category}`} variant="secondary" size="lg">
                  More {cat.label}
                </Button>
              )}
            </div>
            {result.mode === "daily" && hasNext && (
              <Link href="/" className={s.backLink}>
                Back to today
              </Link>
            )}
            {onSettings && (
              <button type="button" className={s.backLink} onClick={onSettings}>
                Change {[game.difficulties && "difficulty", game.themes && "theme"].filter(Boolean).join(" or ")}
              </button>
            )}
            {result.mode === "daily" && <span className={s.note}>Play as often as you like. New puzzles each time, and your best score today counts.</span>}
          </div>

          <div className={s.rateWrap}>
            <RateGame gameId={game.id} title={game.title} plays={plays} />
          </div>
        </div>
      </div>

      {unlocked.length > 0 && (
        <div className={s.unlocks} data-testid="unlocks">
          {unlocked.slice(0, 3).map((a) => (
            <Link key={a.id} href="/profile#achievements" className={s.unlock}>
              <AchievementBadge glyph={a.glyph} color={a.color} done size={34} />
              <span>
                <span className={s.unlockEyebrow}>Achievement unlocked</span>
                {a.title}
              </span>
            </Link>
          ))}
          {unlocked.length > 3 && <span className={s.more}>+{unlocked.length - 3} more on your profile</span>}
        </div>
      )}

      <div className={s.tip} data-testid="tip">
        <span className={s.tipIcon} aria-hidden>
          ✦
        </span>
        <span>
          <b>Tip.</b> {tip}
        </span>
      </div>

      {momentOpen && forgeInfo && daily && (
        <GemMoment
          gem={forgeInfo.gem}
          puzzle={daily.puzzle}
          flawless={!!gemEarned?.flawless}
          onClose={() => {
            setMomentOpen(false);
            setLocked(true);
            setForged(true);
          }}
        />
      )}
      {celebrate && milestone !== null && <StreakCelebration days={milestone} onClose={() => setCelebrate(false)} />}
      {sharing && <ShareSheet text={text} card={card} fileName={`${game.id}-${result.puzzle ?? "free"}`} onClose={() => setSharing(false)} />}
    </div>
  );
}
