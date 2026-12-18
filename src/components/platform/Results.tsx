"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { GemForge } from "@/components/gem/GemForge";
import { Button } from "@/components/ui/Button";
import { AchievementBadge, Flame, GhostIcon } from "@/components/ui/Glyphs";
import { Icon } from "@/components/ui/Icon";
import { allAchievements } from "@/platform/achievements";
import { categoryById, categoryColor } from "@/platform/categories";
import { shareLink } from "@/platform/config";
import { collectedGems, gemOfDay } from "@/platform/gems";
import { usePlayer, useResults, useToday } from "@/platform/hooks";
import { leagueState, makeReference } from "@/platform/league";
import { displayName, markSeen } from "@/platform/player";
import { fmt, sharePattern, shareText } from "@/platform/share";
import { sfx } from "@/platform/sfx";
import { MILESTONES, streakInfo } from "@/platform/streak";
import { tipFor } from "@/platform/tips";
import type { DifficultyId, GameResult, PlayableGame } from "@/platform/types";
import { useDaily } from "@/platform/useDaily";
import { rankAfterFinish, SERVER_SYNC } from "@/platform/server-sync";
import { DuelReplay, ownTimeline } from "./DuelReplay";
import { Celebration } from "./Celebration";
import { ScoreCountUp } from "./ScoreCountUp";
import { ShareSheet } from "./ShareSheet";
import { StreakCelebration } from "./StreakCelebration";
import s from "./Results.module.css";

const sameDifficulty = (r: GameResult, d: DifficultyId) => (r.difficulty ?? "normal") === d;

/** One word for how it went, from the average round quality. Honest, never sarcastic. */
function verdictFor(q: number, pct: number | null, best: boolean, won: boolean | null): { word: string; tone: "top" | "good" | "ok" | "low" } {
  if (won === true) return { word: "Victory", tone: "top" };
  if (won === false) return { word: "So close", tone: "low" };
  if (best) return { word: "New best", tone: "top" };
  // The better of how clean the rounds were and how it ranks.
  const byQ = q >= 0.9 ? 4 : q >= 0.72 ? 3 : q >= 0.5 ? 2 : q >= 0.25 ? 1 : 0;
  const byPct = pct === null ? 0 : pct >= 90 ? 4 : pct >= 70 ? 3 : pct >= 45 ? 2 : pct >= 20 ? 1 : 0;
  const lvl = Math.max(byQ, byPct);
  return ([
    { word: "Tough one", tone: "low" },
    { word: "Not bad", tone: "ok" },
    { word: "Nice work", tone: "good" },
    { word: "Great run", tone: "good" },
    { word: "Brilliant", tone: "top" },
  ] as const)[lvl]!;
}

/** Sparks that burst from behind the score on a great run. Pure CSS, positions are fixed (no randomness in render). */
const SPARKS = Array.from({ length: 18 }, (_, i) => ({ a: (i * 137.5) % 360, d: 90 + ((i * 53) % 70), s: 4 + (i % 3) * 2, t: 1100 + (i % 6) * 40 }));

export function Results({ game, result, previousBest, onAgain }: { game: PlayableGame; result: GameResult; previousBest: number | null; onAgain: () => void }) {
  const [sharing, setSharing] = useState(false);
  const results = useResults();
  const player = usePlayer();
  const today = useToday();
  const daily = useDaily();
  const isBest = previousBest !== null && result.score > previousBest && result.score > 0;
  const correct = result.rounds.filter((r) => r.points > 0).length;
  const quality = result.rounds.length ? result.rounds.reduce((a, r) => a + r.quality, 0) / result.rounds.length : 0;
  const won = result.ghost ? result.score > result.ghost.score : null;
  const cat = categoryById(game.category);

  // The Play button is gone by now; move focus here so keyboard and screen reader users land on the result.
  const root = useRef<HTMLDivElement>(null);
  const scoreRef = useRef<HTMLDivElement>(null);
  const forgeRef = useRef<HTMLElement>(null);
  useEffect(() => root.current?.focus({ preventScroll: true }), []);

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

  // How it compares: your usual score, and your league's players on the same daily.
  const compare = useMemo(() => {
    if (!today) return null;
    const others = results.filter((r) => r.finishedAt !== result.finishedAt || r.gameId !== result.gameId);
    const usual = makeReference(others.filter((r) => r.finishedAt < result.finishedAt))(game.id, today.puzzle + 1);
    const hasHistory = others.some((r) => r.gameId === game.id && r.mode !== "ghost" && sameDifficulty(r, result.difficulty ?? "normal"));
    let league: { beaten: number; played: number } | null = null;
    if (result.mode === "daily") {
      const st = leagueState(results, displayName(player), today.puzzle);
      const scores = st.rows.filter((r) => r.member.kind !== "you").map((r) => r.member.score(today.puzzle, game.id)).filter((x): x is number => x !== null);
      league = { beaten: scores.filter((x) => x < result.score).length, played: scores.length };
    }
    // Percentile: against your league on a daily, otherwise against your own earlier runs.
    let pct: { value: number; of: string } | null = null;
    if (league && league.played >= 3) pct = { value: Math.round((100 * league.beaten) / league.played), of: "of your league today" };
    else if (result.mode !== "daily") {
      const mine = others.filter((r) => r.gameId === game.id && sameDifficulty(r, result.difficulty ?? "normal")).map((r) => r.score);
      if (mine.length >= 3) pct = { value: Math.round((100 * mine.filter((x) => x < result.score).length) / mine.length), of: `of your ${mine.length} earlier runs` };
    }
    return { usual: hasHistory ? usual : null, league, pct };
    // Today arrives a moment after the first render; results are read once it's there.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, today?.puzzle]);
  const vs = (() => {
    const parts: string[] = [];
    if (compare?.usual) {
      const d = Math.round(((result.score - compare.usual) / compare.usual) * 100);
      if (d !== 0) parts.push(`${d > 0 ? "+" : ""}${d}% on my usual`);
    }
    if (compare?.pct && compare.pct.of.includes("league")) parts.push(`better than ${compare.pct.value}% of my league`);
    return parts.length ? parts.join(" · ") : null;
  })();
  const verdict = verdictFor(quality, compare?.pct?.value ?? null, isBest, won);
  const link = shareLink(result.mode === "daily" ? "/daily" : `/play/${game.id}`);
  const text = shareText({ gameTitle: game.title, puzzle: result.mode === "practice" ? undefined : result.puzzle, score: result.score, rounds: result.rounds, ghost: result.ghost, vs, link });
  const tip = useMemo(() => tipFor(game.id, game.category, result.score + result.rounds.length), [game.id, game.category, result]);

  const streak = today && result.mode === "daily" ? streakInfo(results, today.puzzle) : null;
  const firstToday = !!today && result.mode === "daily" && results.filter((r) => r.mode === "daily" && r.puzzle === today.puzzle).length === 1;

  // The Daygem: each daily adds a shard; this game finished the set if the gem is now collected.
  const isTodaysDaily = result.mode === "daily" && !!daily && result.puzzle === daily.puzzle;
  const gemEarned = useMemo(() => {
    if (result.mode !== "daily" || !result.puzzle) return null;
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
    return { gem: gemOfDay(daily.puzzle), shards, slots: daily.slots.map((x) => ({ id: x.game?.id ?? `slot${x.index}`, title: x.game?.title ?? "Rotating", category: x.game?.category, done: x.state === "done", isThis: x.game?.id === game.id })), next: next?.game ?? null };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTodaysDaily, daily?.puzzle]);
  const [locked, setLocked] = useState(false);
  const [forged, setForged] = useState(false);
  useEffect(() => {
    if (!forgeInfo) return;
    // Safety net: the reveal never waits on the 3D (slow devices, no WebGL).
    const a = window.setTimeout(() => setLocked(true), 3300);
    const b = forgeInfo.shards === 3 ? window.setTimeout(() => setForged(true), 4800) : 0;
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [forgeInfo]);
  useEffect(() => {
    if (forged && gemEarned) sfx.sparkle();
  }, [forged, gemEarned]);

  const milestone = streak && firstToday && (MILESTONES as readonly number[]).includes(streak.current) ? streak.current : null;
  const [celebrate, setCelebrate] = useState(false);
  const celebrated = useRef(false);
  useEffect(() => {
    if (milestone === null || celebrated.current) return;
    // Let the score and the gem have their moment first. Marked only when it fires: a re-run of this
    // effect (today's set arriving a moment later) cancels the timer and must be able to start it again.
    const id = window.setTimeout(() => {
      celebrated.current = true;
      setCelebrate(true);
    }, forgeInfo?.shards === 3 ? 4600 : 1300);
    return () => window.clearTimeout(id);
  }, [milestone, forgeInfo]);

  const card = {
    eyebrow: result.mode === "practice" ? "Free play" : `No. ${result.puzzle}`,
    title: game.title,
    badge: result.ghost ? (won ? `Beat ${result.ghost.name}` : `Ghost duel vs ${result.ghost.name}`) : isBest ? "Personal best" : result.difficulty && result.difficulty !== "normal" ? `${result.difficulty[0]!.toUpperCase()}${result.difficulty.slice(1)}` : undefined,
    rows: [{ title: `${correct}/${result.rounds.length} rounds`, color: categoryColor(game.category), rounds: result.rounds, score: result.score }],
    total: result.score,
    streak: streak?.current ?? 0,
    footer: result.mode === "daily" ? "Same puzzle for everyone today." : undefined,
    vs,
    link,
    hook: result.ghost && won ? "Your turn. Beat my ghost." : "Can you beat me?",
  };

  const many = result.rounds.length > 20;
  const stats: { label: string; value: React.ReactNode; href?: string; testId?: string; tone?: string }[] = [];
  if (compare?.league)
    stats.push({
      label: "League today",
      href: "/leagues",
      tone: "#a597ff",
      value: compare.league.played ? (
        <>
          Beat <b className="num">{compare.league.beaten}</b> of {compare.league.played}
        </>
      ) : (
        "First to play"
      ),
    });
  if (compare)
    stats.push({
      label: "Your usual",
      tone: "#6fa8dc",
      value:
        compare.usual === null ? (
          "First time"
        ) : (
          <>
            <b className="num">{fmt(compare.usual)}</b>
            <Delta now={result.score} was={compare.usual} />
          </>
        ),
    });
  if (previousBest !== null) stats.push({ label: `Best before${result.difficulty && result.difficulty !== "normal" ? ` (${result.difficulty})` : ""}`, value: <b className="num">{fmt(previousBest)}</b>, tone: "#f0c866" });
  stats.push({ label: "Time", value: <b className="num">{(result.durationMs / 1000).toFixed(1)}s</b>, tone: "#6cc2c9" });

  return (
    <div className={s.results} ref={root} tabIndex={-1} data-tone={verdict.tone} data-daily={forgeInfo ? true : undefined} style={{ ["--c" as string]: `var(--cat-${game.category})` }} data-testid="results">
      <div className={s.aura} aria-hidden />
      <Celebration level={verdict.tone} color={`var(--cat-${game.category})`} delayMs={1050} anchor={scoreRef} />
      <h1 className="sr-only">
        {game.title} finished. {fmt(result.score)} points, {correct} of {result.rounds.length} correct{isBest ? ", a personal best" : ""}.
      </h1>

      <div className={s.head}>
        <span className={s.catDot} aria-hidden />
        <span className="eyebrow">
          {game.title} · {cat.label} · {result.mode === "daily" ? `Daily No. ${result.puzzle}` : result.mode === "ghost" ? `Ghost duel · No. ${result.puzzle}` : `Free play${result.difficulty ? ` · ${result.difficulty}` : ""}`}
        </span>
      </div>

      <div className={s.grid}>
        <section className={s.hero} aria-label="Your score">
          <div className={s.rays} aria-hidden />
          <div className={s.halo} aria-hidden />
          {(verdict.tone === "top" || verdict.tone === "good") && (
            <div className={s.sparks} aria-hidden>
              {SPARKS.map((p, i) => (
                <i key={i} style={{ ["--a" as string]: `${p.a}deg`, ["--d" as string]: `${p.d}px`, ["--s" as string]: `${p.s}px`, animationDelay: `${p.t}ms` }} />
              ))}
            </div>
          )}
          <div className={s.verdict} aria-hidden>
            {verdict.word.split(" ").map((w, i) => (
              <span key={i} style={{ animationDelay: `${150 + i * 110}ms` }}>
                {w}
              </span>
            ))}
          </div>

          {won !== null && result.ghost && (
            <div className={s.duelResult} data-won={won || undefined} data-testid="duel-result">
              <GhostIcon size={18} />
              {won ? (
                <span>
                  You beat <b>{result.ghost.name}</b> by <b className="num">{fmt(result.score - result.ghost.score)}</b>
                </span>
              ) : (
                <span>
                  <b>{result.ghost.name}</b> wins by <b className="num">{fmt(result.ghost.score - result.score)}</b>
                </span>
              )}
            </div>
          )}

          <div className={s.score} ref={scoreRef} data-testid="final-score" data-score={result.score} aria-hidden>
            <ScoreCountUp value={result.score} durationMs={1000} sound />
            <span className={s.pts}>pts</span>
          </div>
          {isBest && <div className={s.pb}>Personal best · was {fmt(previousBest!)}</div>}

          <div className={s.pattern} data-many={many || undefined} role="img" aria-label={`${correct} of ${result.rounds.length} rounds correct`}>
            {result.rounds.map((r, i) => (
              <span key={i} className={s.square} data-q={r.quality >= 0.8 ? "high" : r.quality >= 0.4 ? "mid" : r.quality > 0 ? "low" : "miss"} style={{ animationDelay: `${700 + Math.min(i, 30) * (many ? 18 : 60)}ms` }} />
            ))}
          </div>
          <div className={s.facts}>
            <span>
              <b className="num">{correct}</b>/{result.rounds.length} correct
            </span>
            {streak && firstToday && streak.current > 0 && (
              <span className={s.streakNote} data-testid="streak-note">
                <Flame size={15} />
                <b className="num">{streak.current}</b>-day streak{streak.current === streak.best && streak.current > 1 ? ", your longest yet" : ""}
              </span>
            )}
          </div>

          {result.mode === "daily" && result.puzzle !== undefined && <LiveRank gameId={result.gameId} puzzle={result.puzzle} />}

          {compare?.pct && (
            <div className={s.pct} data-testid="percentile">
              <div className={s.pctText}>
                Better than <b className="num">{compare.pct.value}%</b> {compare.pct.of}
              </div>
              <div className={s.pctTrack} aria-hidden>
                <span className={s.pctFill} style={{ width: `${Math.max(2, compare.pct.value)}%` }} />
                <span className={s.pctMark} style={{ left: `${compare.pct.value}%` }} />
              </div>
            </div>
          )}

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
        </section>

        {forgeInfo && (
          <section ref={forgeRef} className={s.forge} data-forged={forged || undefined} style={{ ["--glow" as string]: forgeInfo.gem.glow }} aria-label="Today's Daygem">
            <div className={`eyebrow ${s.forgeLab}`}>{forgeInfo.shards === 3 ? `Daygem No. ${daily?.puzzle}` : "Today's Daygem"}</div>
            <GemForge
              gem={forgeInfo.gem}
              shards={forgeInfo.shards}
              size={340}
              background="#100f16"
              delayMs={900}
              paused={sharing || celebrate}
              label={forgeInfo.shards === 3 ? `${forgeInfo.gem.name}, forged from all three shards` : `${forgeInfo.gem.name}, ${forgeInfo.shards} of 3 shards`}
              onLock={() => setLocked(true)}
              onForged={() => setForged(true)}
            />
            <ul className={s.slots}>
              {forgeInfo.slots.map((x) => (
                <li key={x.id} data-on={(x.done && (!x.isThis || locked)) || undefined} style={x.category ? { ["--sc" as string]: `var(--cat-${x.category})` } : undefined}>
                  <i aria-hidden />
                  {x.title}
                </li>
              ))}
            </ul>
            {gemEarned ? (
              <Link href="/profile#gems" className={s.forged} data-testid="gem-earned" data-show={forged || undefined}>
                <span className={s.forgedName}>
                  {gemEarned.flawless ? "Flawless " : ""}
                  {gemEarned.gem.name} forged
                </span>
                <span className={s.forgedSub}>
                  {gemEarned.gem.rarity} · {gemEarned.flawless ? "you beat your usual in all three" : "added to your collection"} <span aria-hidden>→</span>
                </span>
              </Link>
            ) : forgeInfo.shards < 3 ? (
              <p className={s.forgeMsg} data-show={locked || undefined}>
                Shard {forgeInfo.shards} of 3 is in place.{forgeInfo.next ? <> Finish <b>{forgeInfo.next.title}</b> to add the next one.</> : null}
              </p>
            ) : (
              <p className={s.forgeMsg} data-show>
                Today&apos;s Daygem is already in your collection.
              </p>
            )}
          </section>
        )}

        <section className={s.stats} aria-label="How it compares">
          {stats.map((st, i) => {
            const body = (
              <>
                <span className={s.statLabel}>{st.label}</span>
                <span className={s.statValue}>{st.value}</span>
              </>
            );
            const style = { animationDelay: `${1350 + i * 120}ms`, ["--t" as string]: st.tone ?? "#a3a3ad" };
            return st.href ? (
              <Link key={st.label} href={st.href} className={s.stat} style={style}>
                {body}
              </Link>
            ) : (
              <div key={st.label} className={s.stat} style={style}>
                {body}
              </div>
            );
          })}
        </section>
      </div>

      {unlocked.length > 0 && (
        <div className={s.unlocks} data-testid="unlocks">
          {unlocked.slice(0, 3).map((a, i) => (
            <Link key={a.id} href="/profile#achievements" className={s.unlock} style={{ animationDelay: `${1500 + i * 180}ms` }}>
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

      <div className={s.actions}>
        {forgeInfo?.next && !gemEarned && (
          <Button href={`/play/${forgeInfo.next.id}?mode=daily`} variant="accent" size="lg" data-testid="next-daily">
            Next: {forgeInfo.next.title} <span aria-hidden>→</span>
          </Button>
        )}
        <Button variant={forgeInfo?.next && !gemEarned ? "secondary" : "primary"} size="lg" onClick={() => setSharing(true)} data-testid="share-button">
          Share result
        </Button>
        {result.mode === "daily" ? (
          <>
            <Button href={`/play/${game.id}?mode=practice`} variant="secondary" size="lg">
              Play again
            </Button>
            <Button href="/daily" variant="ghost" size="lg">
              Back to today
            </Button>
            <span className={s.note}>Today&apos;s score is locked in. Replays are practice with new puzzles and don&apos;t change it.</span>
          </>
        ) : result.mode === "ghost" ? (
          <>
            <Button variant="secondary" size="lg" onClick={onAgain}>
              Rematch
            </Button>
            <Button href="/daily#ghosts" variant="ghost" size="lg">
              Other duels
            </Button>
          </>
        ) : (
          <Button variant="secondary" size="lg" onClick={onAgain}>
            <Icon name="play" size={12} /> Play again
          </Button>
        )}
      </div>

      <div className={s.tip} data-testid="tip">
        <span className={s.tipIcon} aria-hidden>
          ✦
        </span>
        <span>
          <b>Tip.</b> {tip}
        </span>
      </div>

      {forged && gemEarned && forgeInfo && <Celebration level="top" color={forgeInfo.gem.glow} delayMs={0} anchor={forgeRef} />}
      {celebrate && milestone !== null && <StreakCelebration days={milestone} onClose={() => setCelebrate(false)} />}
      {sharing && <ShareSheet text={text} card={card} fileName={`${game.id}-${result.puzzle ?? "free"}`} onClose={() => setSharing(false)} />}
    </div>
  );
}

function Delta({ now, was }: { now: number; was: number }) {
  if (was <= 0) return null;
  const pct = Math.round(((now - was) / was) * 100);
  if (pct === 0) return <span className={s.delta}>same</span>;
  return (
    <span className={s.delta} data-up={pct > 0 || undefined}>
      {pct > 0 ? "+" : ""}
      {pct}%
    </span>
  );
}

/** "You're #3 of 12 today": this game's real board, once the run has reached the server. */
function LiveRank({ gameId, puzzle }: { gameId: string; puzzle: number }) {
  const [rank, setRank] = useState<{ rank: number; players: number } | null>(null);
  useEffect(() => {
    if (!SERVER_SYNC) return;
    let live = true;
    void rankAfterFinish(gameId, puzzle).then((r) => live && setRank(r));
    return () => {
      live = false;
    };
  }, [gameId, puzzle]);
  if (!rank) return null;
  return (
    <Link href={`/leaderboards?board=games&game=${gameId}`} className={s.liveRank} data-testid="live-rank">
      {rank.players === 1 ? (
        <>First to finish today. You&apos;re <b className="num">#1</b> so far</>
      ) : (
        <>
          You&apos;re <b className="num">#{rank.rank}</b> of <b className="num">{rank.players}</b> today
        </>
      )}
      <span aria-hidden> →</span>
    </Link>
  );
}
