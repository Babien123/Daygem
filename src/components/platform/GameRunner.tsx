"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { LightFace, lightHost, PlayMark } from "@/components/console/LightFace";
import { CategoryPicture, categoryPaint } from "@/components/ui/CategoryPicture";
import { CIcon } from "@/components/console/icons";
import { TiltPoster } from "@/components/console/TiltPoster";
import { useDayRanks } from "@/platform/day-ranks";
import { useAmbient, useBright } from "@/components/console/ambient";
import { GhostIcon } from "@/components/ui/Glyphs";
import { Icon } from "@/components/ui/Icon";
import { LiveScoreContext } from "@/games/kit/live";
import { preloadPart } from "@/games/lazy";
import { LIVE_GAMES } from "@/games/registry";
import { categoryById } from "@/platform/categories";
import { dailySeed } from "@/platform/daily";
import { useResults, useToday } from "@/platform/hooks";
import { bestGhost, type Ghost } from "@/platform/league";
import { displayName, playerStore } from "@/platform/player";
import { bestScore, dailyResult, resultsStore } from "@/platform/results-store";
import { isInSet } from "@/platform/schedule";
import { fmt } from "@/platform/share";
import { setSfxVoice, sfx } from "@/platform/sfx";
import { dateKeyForPuzzle } from "@/platform/theme";
import { useStreak } from "@/platform/useSocial";
import { variantOf } from "@/platform/variant";
import { compactTimeline, valueAt } from "@/platform/timeline";
import type { DifficultyId, GameResult, PlayMode, RoundOutcome } from "@/platform/types";
import { PbFlash } from "./PbFlash";
import { PerfectFlash } from "./PerfectFlash";
import { FavoriteButton } from "./FavoriteButton";
import { CatchUpCard } from "./CatchUpCard";
import { BoardPeek } from "./BoardPeek";
import { GameBoard } from "./GameBoard";
import { Results } from "./Results";
import { SoundToggle } from "./SoundToggle";
import { type BoardData, recordPlay, SERVER_SYNC, syncFinish, syncStart } from "@/platform/server-sync";
import s from "./GameRunner.module.css";

/**
 * What a run is, fixed when Play is pressed: midnight, a changed Daily Set or a tapped setting must
 * not turn a run that has started into another one.
 */
interface Run {
  seed: string;
  mode: PlayMode;
  puzzle?: number;
  /** The day it counts for on the boards (a puzzle number). */
  day?: number;
  replay: boolean;
  difficulty: DifficultyId;
  /** The theme the game is played with, and the same left out when it is the standard one. */
  theme?: string;
  storedTheme?: string;
  /** Yesterday's puzzle, played to save the streak: no ghost to race. */
  rescue?: boolean;
}

type Phase = { name: "intro" } | { name: "countdown"; n: number; run: Run } | { name: "playing"; run: Run; seed: string; startedAt: number } | { name: "results"; result: GameResult; previousBest: number | null; day?: number };

const DIFF_KEY = (id: string) => `daygem:difficulty:${id}`;
const THEME_KEY = (id: string) => `daygem:theme:${id}`;
/** Same difficulty and same theme (a missing theme is the game's default one), so bests compare like with like. */
const sameDifficulty = (r: GameResult, d: DifficultyId, t?: string) => (r.difficulty ?? "normal") === d && (r.theme ?? null) === (t ?? null);
const fmtDay = (puzzle: number) => new Date(`${dateKeyForPuzzle(puzzle)}T12:00:00`).toLocaleDateString("en-US", { weekday: "long" });

/**
 * Everything around a game: intro, countdown, results, saving and sharing.
 * Games only implement the "playing" part. This is what keeps every game consistent.
 *
 * Every run except a ghost duel counts on the game's leaderboards, where a player's best one shows.
 *
 * Modes: "daily" (today's set: the shared puzzle first, then fresh ones as often as you like),
 * "practice" (free play, any difficulty) and
 * "ghost" (an earlier day's puzzle, raced against the best run of that day).
 */
export function GameRunner({ gameId, mode: requested, puzzle: ghostPuzzle, catchUp = false }: { gameId: string; mode: PlayMode; puzzle?: number; /** Opened to catch up a missed day (see streak.ts). */ catchUp?: boolean }) {
  const game = LIVE_GAMES.find((g) => g.id === gameId)!;
  const today = useToday();
  const results = useResults();
  // Only games in today's Daily Set can be played as a daily; anything else is free play.
  const inToday = today ? isInSet(today.puzzle, gameId) : true;
  const ghostOk = !!today && requested === "ghost" && !!ghostPuzzle && ghostPuzzle >= 1 && ghostPuzzle < today.puzzle && isInSet(ghostPuzzle, gameId);
  const mode: PlayMode = requested === "daily" && inToday ? "daily" : ghostOk ? "ghost" : "practice";
  // A lost streak is worth more than a duel: any run of yesterday's puzzle saves it while it can be saved.
  const offer = useStreak()?.rescue ?? null;
  const rescue = mode === "ghost" && offer && offer.puzzle === ghostPuzzle && (offer.kind === "lost" || catchUp) ? offer : null;
  const [phase, setPhase] = useState<Phase>({ name: "intro" });
  const [attempt, setAttempt] = useState(0);
  const [difficulty, setDifficulty] = useState<DifficultyId>("normal");
  const levels = game.difficulties;
  const effDifficulty: DifficultyId = mode === "practice" && levels ? difficulty : "normal";
  const themes = game.themes;
  const [theme, setTheme] = useState<string | undefined>(themes?.[0]?.id);
  // Only free play picks a theme; dailies and duels use the default (first) one. Saved results leave the default out.
  const effTheme = mode === "practice" && themes ? theme : themes?.[0]?.id;
  const storedTheme = themes && effTheme !== themes[0]!.id ? effTheme : undefined;
  // Themes this device has already scored in, marked on the picker (and counted by "Flag expert").
  const playedThemes = useMemo(
    () => new Set(themes ? results.filter((r) => r.gameId === game.id && r.score > 0 && r.mode !== "ghost").map((r) => r.theme ?? themes[0]!.id) : []),
    [results, game.id, themes],
  );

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
  useEffect(() => {
    if (!themes) return;
    try {
      const saved = window.localStorage.getItem(THEME_KEY(game.id));
      if (saved && themes.some((t) => t.id === saved)) setTheme(saved);
    } catch {
      /* ignore */
    }
  }, [game.id, themes]);
  const chooseTheme = (t: string) => {
    setTheme(t);
    sfx.select(Math.min(4, themes!.findIndex((x) => x.id === t)));
    try {
      window.localStorage.setItem(THEME_KEY(game.id), t);
    } catch {
      /* ignore */
    }
  };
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
  // Your place on today's board, once you have a score there: said instead of the bare score.
  const placeToday = useDayRanks(today?.puzzle, existing ? [game.id] : [])[game.id];
  const ready = !!today;
  // The leaderboard further down the start screen, summed up under Play on phones.
  const [board, setBoard] = useState<BoardData | null | "loading">("loading");
  const boardPanel = useRef<HTMLDivElement>(null);
  // Running score for the ghost bar, and over time for duel replays.
  const [live, setLive] = useState(0);
  const samples = useRef<[number, number][]>([]);

  /** Starts a run: decides what it is, tells the server, and counts down. */
  const begin = () => {
    if (!today) return;
    const standard = effDifficulty === "normal" && !storedTheme;
    // A better score in today's game counts wherever it was played, once the daily itself is done.
    const best = inToday && standard && mode !== "ghost" ? dailyResult(results, today.puzzle, game.id) : undefined;
    const runMode: PlayMode = best ? "daily" : mode;
    // The first go at a daily is the puzzle everyone shares. Its answers are known after that, so later goes get new ones.
    const seed = runMode === "ghost" ? dailySeed(ghostPuzzle!, game.id) : runMode === "daily" && !best ? dailySeed(today.puzzle, game.id) : `practice:${game.id}:${Date.now()}`;
    const run: Run = {
      seed,
      mode: runMode,
      puzzle: runMode === "daily" ? today.puzzle : runMode === "ghost" ? ghostPuzzle : undefined,
      day: today.puzzle,
      replay: !!best,
      difficulty: effDifficulty,
      theme: effTheme,
      storedTheme,
      rescue: !!rescue,
    };
    if (runMode !== "ghost") syncStart(seed, { gameId: game.id, daily: runMode === "daily" && !best ? today.puzzle : undefined, difficulty: effDifficulty, theme: storedTheme });
    setLive(0);
    samples.current = [];
    setPhase({ name: "countdown", n: 3, run });
  };

  // The game's own sound character while it plays and on its results.
  useEffect(() => {
    setSfxVoice(phase.name === "playing" || phase.name === "results" ? game.category : null);
  }, [phase.name, game.category]);
  useEffect(() => () => setSfxVoice(null), []);

  // 3-2-1 countdown
  useEffect(() => {
    if (phase.name !== "countdown") return;
    sfx.countdown(phase.n);
    const id = window.setTimeout(() => {
      if (phase.n <= 1) sfx.countdown(0);
      setPhase(phase.n > 1 ? { ...phase, n: phase.n - 1 } : { name: "playing", run: phase.run, seed: phase.run.seed, startedAt: performance.now() });
    }, 600);
    return () => window.clearTimeout(id);
  }, [phase]);

  // "Perfect round!" moment between the last move and the results (only when the game reports a run without misses).
  const [perfect, setPerfect] = useState<string | null>(null);
  const finishing = useRef<string | null>(null);
  const perfectTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(perfectTimer.current), []);
  const onFinish = useCallback(
    ({ perfect: flawless, ...outcome }: { score: number; rounds: RoundOutcome[]; durationMs: number; perfect?: boolean }) => {
      if (phase.name !== "playing" || finishing.current === phase.seed) return;
      finishing.current = phase.seed;
      const { run } = phase;
      const timeline = samples.current.length ? compactTimeline(samples.current, outcome.durationMs, outcome.score) : undefined;
      const prior = resultsStore.getSnapshot().filter((r) => r.gameId === game.id && sameDifficulty(r, run.difficulty, run.storedTheme));
      const previousBest = bestScore(prior, game.id);
      const result: GameResult = {
        gameId: game.id,
        mode: run.mode,
        seed: phase.seed,
        puzzle: run.puzzle,
        ...(run.replay ? { replay: true as const } : {}),
        ...outcome,
        finishedAt: new Date().toISOString(),
        ...(levels && run.mode === "practice" ? { difficulty: run.difficulty } : {}),
        ...(run.storedTheme ? { theme: run.storedTheme } : {}),
        ...(timeline ? { timeline } : {}),
        ...(run.rescue ? { rescue: true as const } : {}),
        ...(run.mode === "ghost" && ghost && !run.rescue ? { ghost: { name: ghost.name, score: ghost.score, puzzle: run.puzzle!, timeline: ghost.timeline } } : {}),
      };
      const isPerfect = !!flawless && outcome.rounds.length >= 3;
      if (isPerfect) result.perfect = true;
      resultsStore.save(result);
      if (result.mode === "ghost") recordPlay(result);
      else syncFinish(result);
      if (isPerfect) {
        setPerfect(phase.seed);
        sfx.perfect();
        perfectTimer.current = window.setTimeout(() => setPhase({ name: "results", result, previousBest, day: run.day }), 1700);
      } else setPhase({ name: "results", result, previousBest, day: run.day });
    },
    [phase, game.id, ghost, levels],
  );

  const playStart = phase.name === "playing" ? phase.startedAt : 0;
  const report = useCallback(
    (n: number) => {
      setLive(n);
      if (playStart) samples.current.push([performance.now() - playStart, n]);
    },
    [playStart],
  );

  // This device's best before this run (same difficulty), for the mid-game "New best!" moment. Not in ghost races.
  const bestBefore = useMemo(
    () => (phase.name === "playing" && phase.run.mode !== "ghost" ? bestScore(resultsStore.getSnapshot().filter((r) => r.gameId === game.id && sameDifficulty(r, phase.run.difficulty, phase.run.storedTheme)), game.id) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [phase.name === "playing" ? phase.seed : null, game.id],
  );

  // The game's own light behind its start screen and its result; dark while you play.
  useAmbient(phase.name === "intro" || phase.name === "results" ? game.id : null);
  useBright(phase.name === "intro");

  // Phones: the site's own top bar steps aside while a game is being played, so the board gets the
  // whole screen (the game's bar has the way out and the sound button).
  const inGame = phase.name === "playing" || phase.name === "countdown";
  useEffect(() => {
    if (!inGame) return;
    document.documentElement.dataset.playing = "";
    return () => {
      delete document.documentElement.dataset.playing;
    };
  }, [inGame]);

  const View = game.View;
  const cat = categoryById(game.category);
  const back = mode === "daily" ? "/" : mode === "ghost" ? "/daily" : "/explore";

  if (phase.name === "playing") {
    const { run } = phase;
    return (
      <div className={s.stage}>
        <div className={s.topbar}>
          <Link href={back} className={s.quit} aria-label="Quit game">
            <Icon name="close" size={18} />
          </Link>
          <span className={s.topTitle} role="heading" aria-level={1}>
            {game.title}
          </span>
          <ModeBadge mode={run.mode} rescue={run.rescue} puzzle={run.puzzle} difficulty={levels && run.mode === "practice" ? run.difficulty : undefined} theme={run.storedTheme ? themes?.find((t) => t.id === run.storedTheme)?.label : undefined} />
          <SoundToggle className={s.quit} testId="game-sound-toggle" />
        </div>
        <PbFlash key={phase.seed} best={bestBefore} live={live} />
        {perfect === phase.seed && <PerfectFlash />}
        {run.mode === "ghost" && ghost && !run.rescue && <GhostBar ghost={ghost} you={live} startedAt={phase.startedAt} />}
        <LiveScoreContext.Provider value={report}>
          <Suspense fallback={<p className={s.loadingGame} role="status">Loading {game.title}…</p>}>
            <View seed={run.seed} mode={run.mode} difficulty={run.difficulty} theme={run.theme} onFinish={onFinish} />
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
        day={phase.day}
        onAgain={() => {
          // Chasing a score: straight into the next run. A duel shows who you race first.
          if (mode !== "ghost") return begin();
          setAttempt((a) => a + 1);
          setPhase({ name: "intro" });
        }}
        onSettings={mode === "practice" && (levels || themes) ? () => setPhase({ name: "intro" }) : undefined}
      />
    );
  }

  // Intro
  const hasChoices = mode === "ghost" || !!(levels || themes) && mode === "practice";
  return (
    <div className={s.intro} style={categoryPaint(game.category)}>
      <Link href={back} className={s.introBack} aria-label={mode === "practice" ? "All games" : "Back to today"}>
        <CIcon name="back" size={22} />
      </Link>
      <div className={s.introTop} data-choices={hasChoices || undefined}>
        <div className={s.introStage}>
          <div className={s.introPoster} aria-hidden>
            <TiltPoster id={game.id} />
          </div>
        </div>
        <div className={s.introMain}>
          <div className={s.introHead}>
            <div className={s.introKicker} data-testid="intro-category">
              <CategoryPicture id={game.category} size={26} />
              {cat.label} · ~{Math.max(1, Math.round(game.durationSec / 60))} min
            </div>
            <h1 className={s.introTitle}>{game.title}</h1>
            <p className={s.introTag}>{game.tagline}</p>
            <div className={s.introBadges}>
              <ModeBadge mode={mode} rescue={!!rescue} puzzle={mode === "ghost" ? ghostPuzzle : today?.puzzle} />
              <FavoriteButton gameId={game.id} title={game.title} placement="intro" />
            </div>
          </div>

          {mode === "ghost" && !rescue && (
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

          {existing && (
            <p className={s.already} data-testid="best-today">
              {placeToday ? (
                <>
                  <b className={s.placeNo} data-lead={placeToday.rank === 1 || undefined}>#{placeToday.rank}</b> today <i>·</i> <strong className="num">{fmt(existing.score)}</strong>
                </>
              ) : (
                <>
                  Your best today: <strong className="num">{fmt(existing.score)}</strong>
                </>
              )}
            </p>
          )}
          {mode === "practice" && themes && (
            <div className={s.themes} role="radiogroup" aria-label="Theme" data-testid="theme-picker">
              <span className={s.themesTitle}>
                Theme<span className={s.themeBlurb}> · {themes.find((t) => t.id === theme)?.blurb ?? ""}</span>
              </span>
              <div className={s.themeGrid}>
                {themes.map((t) => (
                  <button key={t.id} type="button" role="radio" aria-checked={t.id === theme} title={t.blurb} className={s.themeBtn} data-on={t.id === theme || undefined} data-played={playedThemes.has(t.id) || undefined} data-theme={t.id} onClick={() => chooseTheme(t.id)}>
                    {t.label}
                    {playedThemes.has(t.id) && <span className={s.themeTick} aria-label="played"> ✓</span>}
                  </button>
                ))}
              </div>
            </div>
          )}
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
              <p className={s.levelNote} aria-hidden>
                {levels.find((l) => l.id === difficulty)?.blurb}
              </p>
            </div>
          )}
          <div className={s.actions}>
            <Button variant="primary" size="lg" disabled={!ready} onClick={begin} autoFocus className={`${s.startBtn} ${lightHost}`}>
              <LightFace>
                <span className={s.startText}>{mode === "daily" ? (existing ? "Play again" : "Play daily challenge") : rescue ? (rescue.kind === "lost" ? "Save my streak" : "Get my freeze back") : mode === "ghost" ? "Start the duel" : "Play"}</span>
                <PlayMark />
              </LightFace>
            </Button>
            <span className={s.note}>
              {mode === "daily"
                ? existing
                  ? "New puzzles every time. Only a better score changes your place."
                  : "Play as often as you like. Your best score goes on the leaderboard."
                : rescue
                  ? "Any score counts. It doesn't change any leaderboard."
                  : mode === "ghost"
                  ? "Duels never change your daily score. Rematch as often as you like."
                  : `New puzzles every time. Your best score goes on the leaderboard.${levels || themes ? " Each choice above has its own." : ""}`}
            </span>
          </div>
          {mode !== "ghost" && SERVER_SYNC && <BoardPeek data={board} showYou={!existing} onOpen={() => boardPanel.current?.scrollIntoView({ behavior: "smooth", block: "start" })} />}
        </div>
      </div>
      {rescue && <CatchUpCard rescue={rescue} gameId={game.id} />}

      <div className={s.introMore}>
        {mode !== "ghost" && today && (
          <div ref={boardPanel} className={`${s.introPanel} ${s.boardPanel}`}>
            <GameBoard gameId={game.id} puzzle={today.puzzle} variant={variantOf(game, { difficulty: effDifficulty, theme: storedTheme }) ?? ""} compact onData={setBoard} />
          </div>
        )}
        <section className={`${s.howWrap} ${s.introPanel}`} aria-labelledby="how-title">
          <h2 id="how-title" className={s.howTitle}>How to play</h2>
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

function ModeBadge({ mode, puzzle, difficulty, theme, rescue }: { mode: PlayMode; rescue?: boolean; puzzle?: number; difficulty?: DifficultyId; theme?: string }) {
  // The part after the dot drops on narrow phones so the title and sound button keep their room.
  if (mode === "daily") return <Badge tone="accent">Daily{puzzle ? <span className={s.badgeExtra}> · No. {puzzle}</span> : null}</Badge>;
  if (rescue) return <Badge tone="accent">Catch-up{puzzle ? <span className={s.badgeExtra}> · No. {puzzle}</span> : null}</Badge>;
  if (mode === "ghost") return <Badge tone="accent">Ghost duel{puzzle ? <span className={s.badgeExtra}> · No. {puzzle}</span> : null}</Badge>;
  return (
    <Badge tone="neutral">
      Free play{difficulty ? <span className={s.badgeExtra}> · {difficulty[0]!.toUpperCase()}{difficulty.slice(1)}</span> : null}
      {theme ? <span className={s.badgeExtra}> · {theme}</span> : null}
    </Badge>
  );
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
