"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CategoryGlyph } from "@/components/ui/CategoryGlyph";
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
import { variantOf } from "@/platform/variant";
import { compactTimeline, valueAt } from "@/platform/timeline";
import type { DifficultyId, GameResult, PlayMode, RoundOutcome } from "@/platform/types";
import { PbFlash } from "./PbFlash";
import { PerfectFlash } from "./PerfectFlash";
import { GameArt } from "./GameArt";
import { GameBoard } from "./GameBoard";
import { Results } from "./Results";
import { SoundToggle } from "./SoundToggle";
import { recordPlay, syncFinish, syncStart } from "@/platform/server-sync";
import s from "./GameRunner.module.css";

type Phase = { name: "intro" } | { name: "countdown"; n: number } | { name: "playing"; seed: string; startedAt: number } | { name: "results"; result: GameResult; previousBest: number | null };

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
export function GameRunner({ gameId, mode: requested, puzzle: ghostPuzzle }: { gameId: string; mode: PlayMode; puzzle?: number }) {
  const game = LIVE_GAMES.find((g) => g.id === gameId)!;
  const today = useToday();
  const results = useResults();
  // Only games in today's Daily Set can be played as a daily; anything else is free play.
  const inToday = today ? isInSet(today.puzzle, gameId) : true;
  const ghostOk = !!today && requested === "ghost" && !!ghostPuzzle && ghostPuzzle >= 1 && ghostPuzzle < today.puzzle && isInSet(ghostPuzzle, gameId);
  const mode: PlayMode = requested === "daily" && inToday ? "daily" : ghostOk ? "ghost" : "practice";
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
  // Seeds of free play and of another go at a daily are made once per attempt; they must never change mid-game.
  const freshSeed = useMemo(() => `practice:${game.id}:${attempt}:${Date.now()}`, [game.id, attempt]);
  // The first go at a daily is the puzzle everyone shares. Its answers are known after that, so later goes get new ones.
  const seed = mode === "daily" ? (today ? (existing ? freshSeed : dailySeed(today.puzzle, game.id)) : null) : mode === "ghost" ? dailySeed(ghostPuzzle!, game.id) : freshSeed;

  // The game's own sound character while it plays and on its results.
  useEffect(() => {
    setSfxVoice(phase.name === "playing" || phase.name === "results" ? game.category : null);
  }, [phase.name, game.category]);
  useEffect(() => () => setSfxVoice(null), []);

  // What this run is, fixed when it starts: midnight or a changed Daily Set mid-game must not turn it into something else.
  const runInfo = useRef<{ mode: PlayMode; puzzle?: number; day?: number; replay: boolean }>({ mode, replay: false });

  // 3-2-1 countdown
  useEffect(() => {
    if (phase.name !== "countdown" || !seed) return;
    if (phase.n === 3) {
      runInfo.current = { mode, puzzle: mode === "daily" ? today?.puzzle : mode === "ghost" ? ghostPuzzle : undefined, day: today?.puzzle, replay: mode === "daily" && !!existing };
      if (mode !== "ghost") syncStart(seed, { gameId: game.id, daily: mode === "daily" && !existing ? today?.puzzle : undefined, difficulty: effDifficulty, theme: storedTheme });
    }
    sfx.countdown(phase.n);
    const id = window.setTimeout(() => {
      if (phase.n <= 1) sfx.countdown(0);
      setPhase(phase.n > 1 ? { name: "countdown", n: phase.n - 1 } : { name: "playing", seed, startedAt: performance.now() });
    }, 600);
    return () => window.clearTimeout(id);
    // The run is described once, at 3; later changes to today's set don't restart the count.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, seed]);

  // The running score over time, for duel replays.
  const samples = useRef<[number, number][]>([]);
  // "Perfect round!" moment between the last move and the results (only when the game reports a run without misses).
  const [perfect, setPerfect] = useState<string | null>(null);
  const finishing = useRef<string | null>(null);
  const perfectTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(perfectTimer.current), []);
  const onFinish = useCallback(
    ({ perfect: flawless, ...outcome }: { score: number; rounds: RoundOutcome[]; durationMs: number; perfect?: boolean }) => {
      if (phase.name !== "playing" || finishing.current === phase.seed) return;
      finishing.current = phase.seed;
      const run = runInfo.current;
      const timeline = samples.current.length ? compactTimeline(samples.current, outcome.durationMs, outcome.score) : undefined;
      const prior = resultsStore.getSnapshot().filter((r) => r.gameId === game.id && sameDifficulty(r, effDifficulty, storedTheme));
      const previousBest = bestScore(prior, game.id);
      const result: GameResult = {
        gameId: game.id,
        mode: run.mode,
        seed: phase.seed,
        puzzle: run.puzzle,
        ...(run.replay ? { replay: true as const } : {}),
        ...outcome,
        finishedAt: new Date().toISOString(),
        ...(levels && run.mode === "practice" ? { difficulty: effDifficulty } : {}),
        ...(storedTheme ? { theme: storedTheme } : {}),
        ...(timeline ? { timeline } : {}),
        ...(run.mode === "ghost" && ghost ? { ghost: { name: ghost.name, score: ghost.score, puzzle: run.puzzle!, timeline: ghost.timeline } } : {}),
      };
      const isPerfect = !!flawless && outcome.rounds.length >= 3;
      if (isPerfect) result.perfect = true;
      resultsStore.save(result);
      if (result.mode === "ghost") recordPlay(result);
      else syncFinish(result);
      if (isPerfect) {
        setPerfect(phase.seed);
        sfx.perfect();
        perfectTimer.current = window.setTimeout(() => setPhase({ name: "results", result, previousBest }), 1700);
      } else setPhase({ name: "results", result, previousBest });
    },
    [phase, game.id, ghost, levels, effDifficulty, storedTheme],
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

  // This device's best before this run (same difficulty), for the mid-game "New best!" moment. Not in ghost races.
  const bestBefore = useMemo(
    () => (phase.name === "playing" && mode !== "ghost" ? bestScore(resultsStore.getSnapshot().filter((r) => r.gameId === game.id && sameDifficulty(r, effDifficulty, storedTheme)), game.id) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [phase.name === "playing" ? phase.seed : null, game.id, mode, effDifficulty, storedTheme],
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
          <ModeBadge mode={mode} puzzle={mode === "ghost" ? ghostPuzzle : today?.puzzle} difficulty={levels && mode === "practice" ? effDifficulty : undefined} theme={storedTheme ? themes?.find((t) => t.id === storedTheme)?.label : undefined} />
          <SoundToggle className={s.quit} testId="game-sound-toggle" />
        </div>
        <PbFlash key={phase.seed} best={bestBefore} live={live} />
        {perfect === phase.seed && <PerfectFlash />}
        {mode === "ghost" && ghost && <GhostBar ghost={ghost} you={live} startedAt={phase.startedAt} />}
        <LiveScoreContext.Provider value={report}>
          <Suspense fallback={<p className={s.loadingGame} role="status">Loading {game.title}…</p>}>
            <View seed={phase.seed} mode={mode} difficulty={effDifficulty} theme={effTheme} onFinish={onFinish} />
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
        day={runInfo.current.day}
        onAgain={() => {
          setAttempt((a) => a + 1);
          setLive(0);
          samples.current = [];
          // Chasing a score: straight into the next run, unless there is a difficulty, theme or duel to look at first.
          setPhase(mode === "daily" || (mode === "practice" && !levels && !themes) ? { name: "countdown", n: 3 } : { name: "intro" });
        }}
      />
    );
  }

  const start = () => {
    setLive(0);
    samples.current = [];
    setPhase({ name: "countdown", n: 3 });
  };

  // Intro
  return (
    <div className={s.intro}>
      <div className={s.introHead}>
        <div className={s.introArt} style={{ ["--c" as string]: `var(--cat-${game.category})` }} aria-hidden>
          <GameArt id={game.id} category={game.category} Cover={game.Cover} bare />
          <span className={s.introGlyph}>
            <CategoryGlyph category={game.category} size={18} />
          </span>
        </div>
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

      {existing && (
        <p className={s.already} data-testid="best-today">
          Your best today: <strong className="num">{fmt(existing.score)}</strong>
        </p>
      )}
      {mode === "practice" && themes && (
        <div className={s.themes} role="radiogroup" aria-label="Theme" data-testid="theme-picker">
          <span className={`eyebrow ${s.themesTitle}`}>
            Theme<span className={s.themeBlurb}> · {themes.find((t) => t.id === theme)?.blurb ?? ""}</span>
          </span>
          <div className={s.themeGrid}>
            {themes.map((t) => (
              <button key={t.id} type="button" role="radio" aria-checked={t.id === theme} title={t.blurb} className={s.themeBtn} data-on={t.id === theme || undefined} data-theme={t.id} onClick={() => chooseTheme(t.id)}>
                {t.label}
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
        </div>
      )}
      <div className={s.actions}>
        <Button variant="accent" size="lg" disabled={!seed} onClick={start} autoFocus className={s.startBtn}>
          <Icon name="play" size={14} /> {mode === "daily" ? (existing ? "Play again" : "Play daily challenge") : mode === "ghost" ? "Start the duel" : "Play"}
        </Button>
        <span className={s.note}>
          {mode === "daily"
            ? existing
              ? "New puzzles every time. Only a better score changes your place."
              : "Play as often as you like. Your best score goes on the leaderboard."
            : mode === "ghost"
              ? "Duels never change your daily score. Rematch as often as you like."
              : `New puzzles every time. Your best score goes on the leaderboard.${levels || themes ? " Each choice above has its own." : ""}`}
        </span>
      </div>

      {mode !== "ghost" && today && <GameBoard gameId={game.id} puzzle={today.puzzle} variant={variantOf(game, { difficulty: effDifficulty, theme: storedTheme }) ?? ""} compact />}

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

function ModeBadge({ mode, puzzle, difficulty, theme }: { mode: PlayMode; puzzle?: number; difficulty?: DifficultyId; theme?: string }) {
  // The part after the dot drops on narrow phones so the title and sound button keep their room.
  if (mode === "daily") return <Badge tone="accent">Daily{puzzle ? <span className={s.badgeExtra}> · No. {puzzle}</span> : null}</Badge>;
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
