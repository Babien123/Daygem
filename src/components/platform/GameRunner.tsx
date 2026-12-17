"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CategoryGlyph } from "@/components/ui/CategoryGlyph";
import { AchievementBadge, Flame, GhostIcon } from "@/components/ui/Glyphs";
import { Icon } from "@/components/ui/Icon";
import { LiveScoreContext } from "@/games/kit/live";
import { preloadPart } from "@/games/lazy";
import { LIVE_GAMES } from "@/games/registry";
import { allAchievements } from "@/platform/achievements";
import { categoryById, categoryColor } from "@/platform/categories";
import { shareLink } from "@/platform/config";
import { dailySeed } from "@/platform/daily";
import { usePlayer, useResults, useToday } from "@/platform/hooks";
import { bestGhost, type Ghost, leagueState, makeReference } from "@/platform/league";
import { displayName, markSeen, playerStore } from "@/platform/player";
import { bestScore, dailyResult, resultsStore } from "@/platform/results-store";
import { isInSet } from "@/platform/schedule";
import { fmt, sharePattern, shareText } from "@/platform/share";
import { setSfxVoice, sfx } from "@/platform/sfx";
import { streakInfo } from "@/platform/streak";
import { dateKeyForPuzzle } from "@/platform/theme";
import { compactTimeline, valueAt } from "@/platform/timeline";
import type { DifficultyId, GameResult, PlayableGame, PlayMode, RoundOutcome } from "@/platform/types";
import { MILESTONES } from "@/platform/streak";
import { tipFor } from "@/platform/tips";
import { DuelReplay, ownTimeline } from "./DuelReplay";
import { ScoreCountUp } from "./ScoreCountUp";
import { StreakCelebration } from "./StreakCelebration";
import { GemIcon } from "@/components/ui/GemIcon";
import { collectedGems } from "@/platform/gems";
import { ShareSheet } from "./ShareSheet";
import { SoundToggle } from "./SoundToggle";
import { syncFinish, syncStart } from "@/platform/server-sync";
import s from "./GameRunner.module.css";

type Phase = { name: "intro" } | { name: "countdown"; n: number } | { name: "playing"; seed: string; startedAt: number } | { name: "results"; result: GameResult; previousBest: number | null };

const DIFF_KEY = (id: string) => `daygem:difficulty:${id}`;
const sameDifficulty = (r: GameResult, d: DifficultyId) => (r.difficulty ?? "normal") === d;
const fmtDay = (puzzle: number) => new Date(`${dateKeyForPuzzle(puzzle)}T12:00:00`).toLocaleDateString("en-US", { weekday: "long" });

/**
 * Everything around a game: intro, countdown, results, saving and sharing.
 * Games only implement the "playing" part. This is what keeps every game consistent.
 *
 * Modes: "daily" (today's set, one counted attempt), "practice" (free play, any difficulty) and
 * "ghost" (an earlier day's puzzle, raced against the best run of that day).
 */
export function GameRunner({ gameId, mode: requested, puzzle: ghostPuzzle }: { gameId: string; mode: PlayMode; puzzle?: number }) {
  const game = LIVE_GAMES.find((g) => g.id === gameId)!;
  const today = useToday();
  const results = useResults();
  const player = usePlayer();
  // Only games in today's Daily Set can be played as a daily; anything else is free play.
  const inToday = today ? isInSet(today.puzzle, gameId) : true;
  const ghostOk = !!today && requested === "ghost" && !!ghostPuzzle && ghostPuzzle >= 1 && ghostPuzzle < today.puzzle && isInSet(ghostPuzzle, gameId);
  const mode: PlayMode = requested === "daily" && inToday ? "daily" : ghostOk ? "ghost" : "practice";
  const [phase, setPhase] = useState<Phase>({ name: "intro" });
  const [attempt, setAttempt] = useState(0);
  const [difficulty, setDifficulty] = useState<DifficultyId>("normal");
  const levels = game.difficulties;
  const effDifficulty: DifficultyId = mode === "practice" && levels ? difficulty : "normal";

  // The game itself is a separate download; start it while the intro is showing.
  useEffect(() => preloadPart(game.View), [game.View]);

  useEffect(() => {
    if (!levels) return;
    try {
      const saved = window.localStorage.getItem(DIFF_KEY(game.id)) as DifficultyId | null;
      if (saved && levels.some((l) => l.id === saved)) setDifficulty(saved);
    } catch {
      /* ignore */
    }
  }, [game.id, levels]);
  const chooseDifficulty = (d: DifficultyId) => {
    setDifficulty(d);
    sfx.select(levels!.findIndex((l) => l.id === d));
    try {
      window.localStorage.setItem(DIFF_KEY(game.id), d);
    } catch {
      /* ignore */
    }
  };

  // Freeze the ghost when the intro opens, so it can't change mid-duel.
  const ghost = useMemo<Ghost | null>(
    () => (mode === "ghost" && today && ghostPuzzle ? bestGhost(resultsStore.getSnapshot(), displayName(playerStore.get()), playerStore.get().friends, ghostPuzzle, today.puzzle, game.id) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode, today?.puzzle, ghostPuzzle, game.id, attempt],
  );

  const existing = today && mode === "daily" ? dailyResult(results, today.puzzle, game.id) : undefined;
  // Practice seeds are made once per attempt; they must never change mid-game.
  const practiceSeed = useMemo(() => `practice:${game.id}:${attempt}:${Date.now()}`, [game.id, attempt]);
  const seed = mode === "daily" ? (today ? dailySeed(today.puzzle, game.id) : null) : mode === "ghost" ? dailySeed(ghostPuzzle!, game.id) : practiceSeed;

  // The game's own sound character while it plays and on its results.
  useEffect(() => {
    setSfxVoice(phase.name === "playing" || phase.name === "results" ? game.category : null);
  }, [phase.name, game.category]);
  useEffect(() => () => setSfxVoice(null), []);

  // 3-2-1 countdown
  useEffect(() => {
    if (phase.name !== "countdown" || !seed) return;
    sfx.countdown(phase.n);
    const id = window.setTimeout(() => {
      if (phase.n <= 1) sfx.countdown(0);
      setPhase(phase.n > 1 ? { name: "countdown", n: phase.n - 1 } : { name: "playing", seed, startedAt: performance.now() });
    }, 600);
    return () => window.clearTimeout(id);
  }, [phase, seed]);

  // The running score over time, for duel replays.
  const samples = useRef<[number, number][]>([]);
  const onFinish = useCallback(
    (outcome: { score: number; rounds: RoundOutcome[]; durationMs: number }) => {
      if (phase.name !== "playing") return;
      const timeline = samples.current.length ? compactTimeline(samples.current, outcome.durationMs, outcome.score) : undefined;
      const prior = resultsStore.getSnapshot().filter((r) => r.gameId === game.id && sameDifficulty(r, effDifficulty));
      const previousBest = bestScore(prior, game.id);
      const result: GameResult = {
        gameId: game.id,
        mode,
        seed: phase.seed,
        puzzle: mode === "daily" ? today?.puzzle : mode === "ghost" ? ghostPuzzle : undefined,
        ...outcome,
        finishedAt: new Date().toISOString(),
        ...(levels && mode === "practice" ? { difficulty: effDifficulty } : {}),
        ...(timeline ? { timeline } : {}),
        ...(mode === "ghost" && ghost ? { ghost: { name: ghost.name, score: ghost.score, puzzle: ghostPuzzle!, timeline: ghost.timeline } } : {}),
      };
      if (resultsStore.save(result)) syncFinish(result);
      setPhase({ name: "results", result, previousBest });
    },
    [phase, game.id, mode, today, ghostPuzzle, ghost, levels, effDifficulty],
  );

  // Running score, for the ghost bar.
  const [live, setLive] = useState(0);
  const playStart = phase.name === "playing" ? phase.startedAt : 0;
  const report = useCallback(
    (n: number) => {
      setLive(n);
      if (playStart) samples.current.push([performance.now() - playStart, n]);
    },
    [playStart],
  );

  const View = game.View;
  const cat = categoryById(game.category);
  const back = mode === "daily" || mode === "ghost" ? "/daily" : "/explore";

  if (phase.name === "playing") {
    return (
      <div className={s.stage}>
        <div className={s.topbar}>
          <Link href={back} className={s.quit} aria-label="Quit game">
            <Icon name="close" size={18} />
          </Link>
          <span className={s.topTitle} role="heading" aria-level={1}>
            {game.title}
          </span>
          <ModeBadge mode={mode} puzzle={mode === "ghost" ? ghostPuzzle : today?.puzzle} difficulty={levels && mode === "practice" ? effDifficulty : undefined} />
          <SoundToggle className={s.quit} testId="game-sound-toggle" />
        </div>
        {mode === "ghost" && ghost && <GhostBar ghost={ghost} you={live} startedAt={phase.startedAt} />}
        <LiveScoreContext.Provider value={report}>
          <Suspense fallback={<p className={s.loadingGame} role="status">Loading {game.title}…</p>}>
            <View seed={phase.seed} mode={mode} difficulty={effDifficulty} onFinish={onFinish} />
          </Suspense>
        </LiveScoreContext.Provider>
      </div>
    );
  }

  if (phase.name === "countdown") {
    return (
      <div className={s.stage}>
        <div className={s.countdown} aria-live="assertive">
          <span key={phase.n} className={`${s.count} num`}>
            {phase.n}
          </span>
        </div>
      </div>
    );
  }

  if (phase.name === "results") {
    return (
      <Results
        game={game}
        result={phase.result}
        previousBest={phase.previousBest}
        onAgain={() => {
          setAttempt((a) => a + 1);
          setLive(0);
          setPhase({ name: "intro" });
        }}
      />
    );
  }

  const start = () => {
    setLive(0);
    samples.current = [];
    if (mode === "daily" && today && !existing) syncStart(game.id, today.puzzle);
    setPhase({ name: "countdown", n: 3 });
  };

  // Intro
  return (
    <div className={s.intro}>
      <div className={s.introHead}>
        <span className={s.glyph}>
          <CategoryGlyph category={game.category} size={26} />
        </span>
        <div className="eyebrow">
          {cat.label} · ~{Math.max(1, Math.round(game.durationSec / 60))} min
        </div>
        <h1 className={s.introTitle}>{game.title}</h1>
        <p className={s.introTag}>{game.tagline}</p>
        <ModeBadge mode={mode} puzzle={mode === "ghost" ? ghostPuzzle : today?.puzzle} />
      </div>

      {mode === "ghost" && (
        <div className={s.ghostCard} data-testid="ghost-intro">
          <span className={s.ghostIcon}>
            <GhostIcon size={22} />
          </span>
          <div>
            <div className={s.ghostTitle}>Ghost duel · {fmtDay(ghostPuzzle!)}&apos;s puzzle</div>
            {ghost ? (
              <p>
                You race <b>{ghost.kind === "you" ? "your own run" : ghost.name}</b>
                {ghost.kind === "rival" ? " (practice rival)" : ghost.kind === "friend" ? " (friend)" : ""}, the best score on this puzzle: <b className="num">{fmt(ghost.score)}</b>. Their pace shows above the game.
              </p>
            ) : (
              <p>Nobody played this puzzle, so there is no ghost to race. It still plays as practice.</p>
            )}
          </div>
        </div>
      )}

      {existing ? (
        <div className={s.already}>
          <p>
            You played today&apos;s {game.title} and scored <strong className="num">{fmt(existing.score)}</strong>. Your first attempt is the one that counts, but you can keep playing for fun with new puzzles.
          </p>
          <div className={s.actions}>
            <Button href={`/play/${game.id}?mode=practice`} variant="accent" size="lg">
              Play again
            </Button>
            <Button href="/daily" variant="ghost" size="lg">
              Back to today
            </Button>
          </div>
        </div>
      ) : (
        <>
          {mode === "practice" && levels && (
            <div className={s.levels} role="radiogroup" aria-label="Difficulty" data-testid="difficulty">
              {levels.map((l) => (
                <button key={l.id} type="button" role="radio" aria-checked={l.id === difficulty} className={s.level} data-on={l.id === difficulty || undefined} onClick={() => chooseDifficulty(l.id)}>
                  <span className={s.levelName}>
                    <DiffPips id={l.id} />
                    {l.label}
                  </span>
                  <span className={s.levelBlurb}>{l.blurb}</span>
                </button>
              ))}
            </div>
          )}
          <div className={s.actions}>
            <Button variant={mode === "practice" ? "primary" : "accent"} size="lg" disabled={!seed} onClick={start} autoFocus>
              <Icon name="play" size={14} /> {mode === "daily" ? "Play daily challenge" : mode === "ghost" ? "Start the duel" : "Play"}
            </Button>
            <span className={s.note}>
              {mode === "daily"
                ? "One attempt counts. Replays are free play."
                : mode === "ghost"
                  ? "Duels never change your daily score. Rematch as often as you like."
                  : levels
                    ? "Free play: new puzzles every time. Dailies always use Normal."
                    : "Free play: new puzzles every time, doesn't affect today's score."}
            </span>
          </div>
        </>
      )}

      <section className={s.howWrap} aria-labelledby="how-title">
        <h2 id="how-title" className={`eyebrow ${s.howTitle}`}>How to play</h2>
        <ol className={s.how}>
          {game.howToPlay.map((line, i) => (
            <li key={i}>
              <span className="num">{i + 1}</span>
              {line}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function DiffPips({ id }: { id: DifficultyId }) {
  const n = id === "easy" ? 1 : id === "normal" ? 2 : 3;
  return (
    <span className={s.pips} aria-hidden>
      {[1, 2, 3].map((k) => (
        <i key={k} data-on={k <= n || undefined} />
      ))}
    </span>
  );
}

function ModeBadge({ mode, puzzle, difficulty }: { mode: PlayMode; puzzle?: number; difficulty?: DifficultyId }) {
  if (mode === "daily") return <Badge tone="accent">Daily{puzzle ? ` · No. ${puzzle}` : ""}</Badge>;
  if (mode === "ghost") return <Badge tone="accent">Ghost duel{puzzle ? ` · No. ${puzzle}` : ""}</Badge>;
  return <Badge tone="neutral">Free play{difficulty ? ` · ${difficulty[0]!.toUpperCase()}${difficulty.slice(1)}` : ""}</Badge>;
}

/** You vs the ghost, live: the ghost's score grows at the pace of their run. */
function GhostBar({ ghost, you, startedAt }: { ghost: Ghost; you: number; startedAt: number }) {
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(performance.now()), 200);
    return () => window.clearInterval(id);
  }, []);
  // The ghost replays their run: points land when they landed for them.
  const g = valueAt(ghost.timeline, now - startedAt);
  const lead = you - g;
  const max = Math.max(1, ghost.score, you);
  return (
    <div className={s.ghostBar} data-testid="ghost-bar" data-lead={lead >= 0 ? "you" : "ghost"}>
      <div className={s.gbRow}>
        <span className={s.gbYou}>
          You <b className="num">{fmt(you)}</b>
        </span>
        <span className={s.gbLead}>{lead === 0 ? "Level" : lead > 0 ? `+${fmt(lead)} ahead` : `${fmt(-lead)} behind`}</span>
        <span className={s.gbGhost}>
          <GhostIcon size={14} /> {ghost.kind === "you" ? "Your run" : ghost.name} <b className="num">{fmt(g)}</b>
        </span>
      </div>
      <div className={s.gbTrack} aria-hidden>
        <span className={s.gbFillYou} style={{ width: `${(you / max) * 100}%` }} />
        <span className={s.gbFillGhost} style={{ width: `${(g / max) * 100}%` }} />
        <span className={s.gbTarget} style={{ left: `${(ghost.score / max) * 100}%` }} />
      </div>
    </div>
  );
}

function Results({ game, result, previousBest, onAgain }: { game: PlayableGame; result: GameResult; previousBest: number | null; onAgain: () => void }) {
  const [sharing, setSharing] = useState(false);
  const results = useResults();
  const player = usePlayer();
  const today = useToday();
  const isBest = previousBest !== null && result.score > previousBest;
  const correct = result.rounds.filter((r) => r.points > 0).length;

  // The Play button is gone by now; move focus here so keyboard and screen reader users land on the result.
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => root.current?.focus({ preventScroll: true }), []);

  useEffect(() => {
    const q = result.rounds.length ? result.rounds.reduce((a, r) => a + r.quality, 0) / result.rounds.length : 0;
    const id = window.setTimeout(() => {
      sfx.finish(result.ghost ? (result.score > result.ghost.score ? Math.max(q, 0.8) : Math.min(q, 0.2)) : q);
      if (isBest && result.score > 0) sfx.sparkle();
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
  const link = shareLink(result.mode === "daily" ? "/daily" : `/play/${game.id}`);
  const text = shareText({ gameTitle: game.title, puzzle: result.mode === "practice" ? undefined : result.puzzle, score: result.score, rounds: result.rounds, ghost: result.ghost, vs, link });
  const tip = useMemo(() => tipFor(game.id, game.category, result.score + result.rounds.length), [game.id, game.category, result]);

  const streak = today && result.mode === "daily" ? streakInfo(results, today.puzzle) : null;
  const firstToday = !!today && result.mode === "daily" && results.filter((r) => r.mode === "daily" && r.puzzle === today.puzzle).length === 1;
  const won = result.ghost ? result.score > result.ghost.score : null;
  // This game finished the Daily Set: today's gem is yours.
  const gemEarned = useMemo(() => {
    if (result.mode !== "daily" || !result.puzzle) return null;
    const c = collectedGems(results).find((x) => x.puzzle === result.puzzle);
    const last = results.filter((r) => r.mode === "daily" && r.puzzle === result.puzzle).every((r) => r.finishedAt <= result.finishedAt);
    return c && last ? c : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);
  useEffect(() => {
    if (!gemEarned) return;
    const id = window.setTimeout(() => sfx.sparkle(), 1000);
    return () => window.clearTimeout(id);
  }, [gemEarned]);
  const milestone = streak && firstToday && (MILESTONES as readonly number[]).includes(streak.current) ? streak.current : null;
  const [celebrate, setCelebrate] = useState(false);
  const celebrated = useRef(false);
  useEffect(() => {
    if (milestone !== null && !celebrated.current) {
      celebrated.current = true;
      setCelebrate(true);
    }
  }, [milestone]);

  const card = {
    eyebrow: result.mode === "practice" ? "Free play" : `No. ${result.puzzle}`,
    title: game.title,
    badge: result.ghost ? (won ? `Beat ${result.ghost.name}` : `Ghost duel vs ${result.ghost.name}`) : isBest && result.score > 0 ? "Personal best" : result.difficulty && result.difficulty !== "normal" ? `${result.difficulty[0]!.toUpperCase()}${result.difficulty.slice(1)}` : undefined,
    rows: [{ title: `${correct}/${result.rounds.length} rounds`, color: categoryColor(game.category), rounds: result.rounds, score: result.score }],
    total: result.score,
    streak: streak?.current ?? 0,
    footer: result.mode === "daily" ? "Same puzzle for everyone today." : undefined,
    vs,
    link,
    hook: result.ghost && won ? "Your turn. Beat my ghost." : "Can you beat me?",
  };

  return (
    <div className={s.results} ref={root} tabIndex={-1}>
      <h1 className="sr-only">
        {game.title} finished. {fmt(result.score)} points, {correct} of {result.rounds.length} correct{isBest && result.score > 0 ? ", a personal best" : ""}.
      </h1>
      <div className="eyebrow">
        {game.title} · {result.mode === "daily" ? `Daily No. ${result.puzzle}` : result.mode === "ghost" ? `Ghost duel · No. ${result.puzzle}` : `Free play${result.difficulty ? ` · ${result.difficulty}` : ""}`}
      </div>

      {won !== null && result.ghost && (
        <div className={s.duelResult} data-won={won || undefined} data-testid="duel-result">
          <GhostIcon size={20} />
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

      {result.ghost && (
        <DuelReplay
          you={ownTimeline(result.timeline, result.score, result.durationMs, result.finishedAt)}
          ghost={result.ghost.timeline}
          ghostName={result.ghost.name}
          durationMs={result.durationMs}
          ghostScore={result.ghost.score}
          yourScore={result.score}
        />
      )}

      <div className={s.bigScore} data-testid="final-score" aria-hidden>
        <ScoreCountUp value={result.score} sound />
        <span className={s.of}>pts</span>
      </div>
      <div className={s.pattern} data-many={result.rounds.length > 20 || undefined} role="img" aria-label={`${correct} of ${result.rounds.length} rounds correct`}>
        {result.rounds.map((r, i) => (
          <span key={i} className={s.square} data-q={r.quality >= 0.8 ? "high" : r.quality >= 0.4 ? "mid" : r.quality > 0 ? "low" : "miss"} style={{ animationDelay: `${300 + Math.min(i, 30) * (result.rounds.length > 20 ? 20 : 70)}ms` }} />
        ))}
      </div>
      <div className={s.facts}>
        <span>
          <span className="num">{correct}</span>/{result.rounds.length} correct
        </span>
        <span aria-hidden>·</span>
        <span className="num">{(result.durationMs / 1000).toFixed(1)}s</span>
        {isBest && result.score > 0 && (
          <>
            <span aria-hidden>·</span>
            <span className={s.pb}>Personal best</span>
          </>
        )}
      </div>

      {compare?.pct && (
        <div className={s.pct} data-testid="percentile">
          <div className={s.pctText}>
            Better than <b className="num">{compare.pct.value}%</b> {compare.pct.of}
          </div>
          <div className={s.pctTrack} aria-hidden>
            <span className={s.pctFill} style={{ width: `${compare.pct.value}%` }} />
            <span className={s.pctMark} style={{ left: `${compare.pct.value}%` }} />
          </div>
        </div>
      )}

      {streak && firstToday && streak.current > 0 && (
        <div className={s.streakNote} data-testid="streak-note">
          <Flame size={18} />
          <span>
            <b className="num">{streak.current}</b>-day streak{streak.current === streak.best && streak.current > 1 ? ", your longest yet" : ""}
          </span>
        </div>
      )}

      {gemEarned && (
        <Link href="/profile#gems" className={s.gemEarned} style={{ ["--glow" as string]: gemEarned.gem.glow }} data-testid="gem-earned">
          <GemIcon gem={gemEarned.gem} size={38} flawless={gemEarned.flawless} />
          <span>
            <span className={s.unlockEyebrow}>Daily Set complete</span>
            You collected today&apos;s {gemEarned.flawless ? "flawless " : ""}
            <b>{gemEarned.gem.name}</b>
          </span>
        </Link>
      )}

      {unlocked.length > 0 && (
        <div className={s.unlocks} data-testid="unlocks">
          {unlocked.slice(0, 3).map((a, i) => (
            <Link key={a.id} href="/profile#achievements" className={s.unlock} style={{ animationDelay: `${1100 + i * 180}ms` }}>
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

      {compare && (
        <div className={s.compare}>
          {compare.league && (
            <div className={s.compareRow}>
              <span>Your league today</span>
              <Link href="/leagues" className={s.compareVal}>
                {compare.league.played ? (
                  <>
                    Beat <b className="num">{compare.league.beaten}</b> of {compare.league.played} so far
                  </>
                ) : (
                  "First to play"
                )}{" "}
                →
              </Link>
            </div>
          )}
          <div className={s.compareRow}>
            <span>Your usual</span>
            <span className={s.compareVal}>
              {compare.usual === null ? (
                "First time"
              ) : (
                <>
                  <b className="num">{fmt(compare.usual)}</b>
                  <Delta now={result.score} was={compare.usual} />
                </>
              )}
            </span>
          </div>
          {previousBest !== null && (
            <div className={s.compareRow}>
              <span>Best before{result.difficulty && result.difficulty !== "normal" ? ` (${result.difficulty})` : ""}</span>
              <span className={s.compareVal}>
                <b className="num">{fmt(previousBest)}</b>
              </span>
            </div>
          )}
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

      <div className={s.actions}>
        <Button variant="primary" size="lg" onClick={() => setSharing(true)} data-testid="share-button">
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
            Play again
          </Button>
        )}
      </div>
      <pre className={s.preview} aria-label="Share preview">
        {text.split("\n")[0]}
        {"\n"}
        {sharePattern(result.rounds)}
      </pre>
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

