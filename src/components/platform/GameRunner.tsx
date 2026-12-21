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
import { challengePlay, type Challenge } from "@/platform/challenge";
import { bestGhost, type Ghost } from "@/platform/league";
import { displayName, playerStore } from "@/platform/player";
import { bestScore, dailyResult, resultsStore } from "@/platform/results-store";
import { isInSet } from "@/platform/schedule";
import { fmt } from "@/platform/share";
import { setSfxVoice, sfx } from "@/platform/sfx";
import { dateKeyForPuzzle } from "@/platform/theme";
import { compactTimeline, syntheticTimeline, valueAt } from "@/platform/timeline";
import type { DifficultyId, GameResult, PlayMode, RoundOutcome } from "@/platform/types";
import { PbFlash } from "./PbFlash";
import { PerfectFlash } from "./PerfectFlash";
import { GameArt } from "./GameArt";
import { Results } from "./Results";
import { SoundToggle } from "./SoundToggle";
import { syncFinish, syncPlay, syncStart } from "@/platform/server-sync";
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
 * Modes: "daily" (today's set, one counted attempt), "practice" (free play, any difficulty) and
 * "ghost" (an earlier day's puzzle, raced against the best run of that day).
 */
export function GameRunner({ gameId, mode: requestedMode, puzzle: requestedPuzzle, challenge }: { gameId: string; mode: PlayMode; puzzle?: number; /** From a friend's challenge link (?c=). */ challenge?: Challenge | null }) {
  const game = LIVE_GAMES.find((g) => g.id === gameId)!;
  const today = useToday();
  const results = useResults();
  // A challenge is your daily if you haven't played that puzzle yet, else a duel against their run.
  const cPlay = challenge && today ? challengePlay(challenge, gameId, today.puzzle, !!dailyResult(results, today.puzzle, gameId), (p) => isInSet(p, gameId)) : null;
  const fromChallenge = cPlay === "daily" || cPlay === "duel";
  const requested: PlayMode = cPlay === "daily" ? "daily" : cPlay === "duel" ? "ghost" : requestedMode;
  const ghostPuzzle = fromChallenge ? challenge!.puzzle : requestedPuzzle;
  // Only games in today's Daily Set can be played as a daily; anything else is free play.
  const inToday = today ? isInSet(today.puzzle, gameId) : true;
  // Ghost duels are for earlier days; a challenge may also duel on today's puzzle once you've played it.
  const ghostOk = !!today && requested === "ghost" && !!ghostPuzzle && ghostPuzzle >= 1 && (ghostPuzzle < today.puzzle || (fromChallenge && ghostPuzzle === today.puzzle)) && isInSet(ghostPuzzle, gameId);
  const liveMode: PlayMode = requested === "daily" && inToday ? "daily" : ghostOk ? "ghost" : "practice";
  // Fixed from Start to the results: finishing a challenge daily must not turn the run into a duel mid-way.
  const [frozenMode, setFrozenMode] = useState<PlayMode | null>(null);
  const mode = frozenMode ?? liveMode;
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
    () =>
      fromChallenge && (mode === "ghost" || mode === "daily")
        ? challengeGhost(challenge!, game.durationSec)
        : mode === "ghost" && today && ghostPuzzle
          ? bestGhost(resultsStore.getSnapshot(), displayName(playerStore.get()), playerStore.get().friends, ghostPuzzle, today.puzzle, game.id)
          : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode, today?.puzzle, ghostPuzzle, game.id, attempt, fromChallenge],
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
  // "Perfect round!" moment between the last move and the results (only when the game reports a run without misses).
  const [perfect, setPerfect] = useState<string | null>(null);
  const finishing = useRef<string | null>(null);
  const perfectTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(perfectTimer.current), []);
  const onFinish = useCallback(
    ({ perfect: flawless, ...outcome }: { score: number; rounds: RoundOutcome[]; durationMs: number; perfect?: boolean }) => {
      if (phase.name !== "playing" || finishing.current === phase.seed) return;
      finishing.current = phase.seed;
      const timeline = samples.current.length ? compactTimeline(samples.current, outcome.durationMs, outcome.score) : undefined;
      const prior = resultsStore.getSnapshot().filter((r) => r.gameId === game.id && sameDifficulty(r, effDifficulty, storedTheme));
      const previousBest = bestScore(prior, game.id);
      const result: GameResult = {
        gameId: game.id,
        mode,
        seed: phase.seed,
        puzzle: mode === "daily" ? today?.puzzle : mode === "ghost" ? ghostPuzzle : undefined,
        ...outcome,
        finishedAt: new Date().toISOString(),
        ...(levels && mode === "practice" ? { difficulty: effDifficulty } : {}),
        ...(storedTheme ? { theme: storedTheme } : {}),
        ...(timeline ? { timeline } : {}),
        ...(mode === "ghost" && ghost ? { ghost: { name: ghost.name, score: ghost.score, puzzle: ghostPuzzle!, timeline: ghost.timeline, ...(fromChallenge ? { challenge: true as const } : {}) } } : {}),
        ...(mode === "daily" && fromChallenge && ghost ? { challenge: { name: ghost.name, score: ghost.score } } : {}),
      };
      const isPerfect = !!flawless && outcome.rounds.length >= 3;
      if (isPerfect) result.perfect = true;
      if (resultsStore.save(result)) {
        if (result.mode === "daily") syncFinish(result);
        else syncPlay(result);
      }
      if (isPerfect) {
        setPerfect(phase.seed);
        sfx.perfect();
        perfectTimer.current = window.setTimeout(() => setPhase({ name: "results", result, previousBest }), 1700);
      } else setPhase({ name: "results", result, previousBest });
    },
    [phase, game.id, mode, today, ghostPuzzle, ghost, levels, effDifficulty, storedTheme, fromChallenge],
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
        {(mode === "ghost" || (mode === "daily" && fromChallenge)) && ghost && <GhostBar ghost={ghost} you={live} startedAt={phase.startedAt} />}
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
        onAgain={() => {
          setFrozenMode(null);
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
    setFrozenMode(mode);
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

      {fromChallenge && ghost && (mode === "daily" || mode === "ghost") ? (
        <div className={s.ghostCard} data-testid="challenge-intro" data-play={mode}>
          <span className={s.ghostIcon} aria-hidden>
            ⚔️
          </span>
          <div>
            <div className={s.ghostTitle}>
              {ghost.name} challenged you · <span className="num">{fmt(ghost.score)}</span>
            </div>
            {mode === "daily" ? (
              <p>
                Beat <b>{ghost.name}</b> on today&apos;s {game.title}. This is your daily, so this run counts as usual. Their pace shows above the game.
              </p>
            ) : (
              <p>
                {challenge!.puzzle === today?.puzzle ? <>You already played today&apos;s {game.title}, so this is a duel on the same puzzle</> : <>A duel on {fmtDay(challenge!.puzzle)}&apos;s puzzle</>}. Race <b>{ghost.name}</b>&apos;s run: it never changes your daily score.
              </p>
            )}
          </div>
        </div>
      ) : cPlay === "later" ? (
        <div className={s.ghostCard} data-testid="challenge-later">
          <span className={s.ghostIcon} aria-hidden>
            ⚔️
          </span>
          <div>
            <div className={s.ghostTitle}>{challenge!.name}&apos;s challenge opens tomorrow</div>
            <p>{challenge!.name} is a day ahead of you (No. {challenge!.puzzle}). Come back tomorrow to race their run. Until then, this is free play.</p>
          </div>
        </div>
      ) : null}

      {mode === "ghost" && !fromChallenge && (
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
              <Icon name="play" size={14} /> {mode === "daily" ? "Play daily challenge" : mode === "ghost" ? "Start the duel" : "Play"}
            </Button>
            <span className={s.note}>
              {mode === "daily"
                ? "One attempt counts. Replays are free play."
                : mode === "ghost"
                  ? "Duels never change your daily score. Rematch as often as you like."
                  : levels
                    ? "Free play: new puzzles every time. Dailies always use Normal."
                    : themes
                      ? `Free play: new puzzles every time. Dailies always use ${themes[0]!.label}.`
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

/** A friend's run from their challenge link; their real pace when the link carried it. */
function challengeGhost(c: Challenge, durationSec: number): Ghost {
  const ms = c.timeline?.length ? c.timeline[c.timeline.length - 1]![0] : durationSec * 1000 * 0.85;
  return { name: c.name, kind: "friend", score: c.score, durationMs: ms, timeline: c.timeline && c.timeline.length > 1 ? c.timeline : syntheticTimeline(`challenge:${c.name}:${c.puzzle}:${c.gameId}`, c.score, ms) };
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
