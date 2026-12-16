"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createSequence, ECHO_COLORS, failedLevel, type Level, playbackTiming, scoreLevel, SETTINGS, TILES } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Echo.module.css";

type Phase = "watch" | "repeat" | "cleared" | "over" | "retry";
const LEAD_IN_MS = 850;
const CLEARED_MS = 650;
const OVER_MS = 2000;
const PRESS_MS = 180;

export function EchoGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const sequence = useMemo(() => createSequence(seed), [seed]);
  const { tapMs: TAP_TIMEOUT_MS, lives: LIVES } = SETTINGS[difficulty];
  const [level, setLevel] = useState(1);
  /** Easy forgives one mistake: the level replays. */
  const [lives, setLives] = useState(LIVES);
  const livesRef = useRef(LIVES);
  const [replay, setReplay] = useState(0);
  const [phase, setPhase] = useState<Phase>("watch");
  const phaseRef = useRef<Phase>("watch");
  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };
  const [lit, setLit] = useState<number | null>(null);
  /** Bumps on every flash, so the ripple restarts even when the same tile lights twice. */
  const [flash, setFlash] = useState(0);
  const [pressed, setPressed] = useState<{ tile: number; key: number } | null>(null);
  const [progress, setProgress] = useState(0);
  const progressRef = useRef(0);
  const [wrong, setWrong] = useState<number | null>(null);
  const [levels, setLevels] = useState<Level[]>([]);
  const levelsRef = useRef<Level[]>([]);
  const gaps = useRef<number[]>([]);
  const lastTap = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const idle = useRef<number | undefined>(undefined);

  const record = (l: Level) => {
    levelsRef.current = [...levelsRef.current, l];
    setLevels(levelsRef.current);
  };

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const all = levelsRef.current;
    onFinish({
      score: sumPoints(all),
      rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
      durationMs: Math.round(performance.now() - gameStart.current),
    });
  }, [onFinish]);

  const lose = useCallback(
    (tile: number | null) => {
      window.clearTimeout(idle.current);
      setWrong(tile);
      if (livesRef.current > 1) {
        livesRef.current -= 1;
        setLives(livesRef.current);
        go("retry");
        return;
      }
      record(failedLevel(level));
      go("over");
    },
    [level],
  );

  const armIdle = useCallback(() => {
    window.clearTimeout(idle.current);
    idle.current = window.setTimeout(() => {
      if (phaseRef.current === "repeat") lose(null);
    }, TAP_TIMEOUT_MS);
  }, [lose]);

  // Play the sequence for this level, then hand over.
  useEffect(() => {
    if (level === 1) gameStart.current = performance.now();
    go("watch");
    setProgress(0);
    progressRef.current = 0;
    gaps.current = [];
    setWrong(null);
    const { onMs, gapMs } = playbackTiming(level, difficulty);
    const timers: number[] = [];
    for (let i = 0; i < level; i++) {
      const t = LEAD_IN_MS + i * (onMs + gapMs);
      timers.push(
        window.setTimeout(() => {
          setLit(sequence[i]!);
          sfx.pad(sequence[i]!);
          setFlash((f) => f + 1);
        }, t),
      );
      timers.push(window.setTimeout(() => setLit(null), t + onMs));
    }
    timers.push(
      window.setTimeout(() => {
        lastTap.current = performance.now();
        go("repeat");
        armIdle();
      }, LEAD_IN_MS + level * (onMs + gapMs)),
    );
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      window.clearTimeout(idle.current);
    };
  }, [level, sequence, armIdle, replay, difficulty]);

  useEffect(() => {
    if (phase === "cleared") {
      const id = window.setTimeout(() => setLevel((l) => l + 1), CLEARED_MS);
      return () => window.clearTimeout(id);
    }
    if (phase === "retry") {
      const id = window.setTimeout(() => setReplay((r) => r + 1), OVER_MS);
      return () => window.clearTimeout(id);
    }
    if (phase === "over") {
      const id = window.setTimeout(finish, OVER_MS);
      return () => window.clearTimeout(id);
    }
  }, [phase, finish]);

  const tap = useCallback(
    (tile: number) => {
      if (phaseRef.current !== "repeat") return;
      const now = performance.now();
      setPressed({ tile, key: now });
      setFlash((f) => f + 1);
      const i = progressRef.current;
      if (tile !== sequence[i]) {
        lose(tile);
        return;
      }
      sfx.pad(tile);
      gaps.current.push(now - lastTap.current);
      lastTap.current = now;
      progressRef.current = i + 1;
      setProgress(i + 1);
      if (i + 1 === level) {
        window.clearTimeout(idle.current);
        record(scoreLevel(level, gaps.current));
        go("cleared");
      } else armIdle();
    },
    [sequence, level, lose, armIdle],
  );

  useEffect(() => {
    if (!pressed) return;
    const id = window.setTimeout(() => setPressed(null), PRESS_MS);
    return () => window.clearTimeout(id);
  }, [pressed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const i = "123456789".indexOf(e.key);
      if (i >= 0) tap(i);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tap]);

  const score = sumPoints(levels);
  const last = levels[levels.length - 1];
  const answerTile = phase === "over" || phase === "retry" ? sequence[progress] : undefined;

  const prompt =
    phase === "watch" ? "Watch" : phase === "repeat" ? "Your turn" : phase === "cleared" ? "Perfect" : phase === "retry" ? "One more chance" : wrong === null ? "Too slow" : "Wrong tile";

  return (
    <div className={s.game} data-nofx>
      <GameHud
        round={level}
        label="Level"
        prompt={prompt}
        score={score}
        timer={phase === "repeat" ? { key: `${level}-${progress}`, ms: TAP_TIMEOUT_MS, tone: "accent" } : null}
      />

      <div className={s.gridWrap} style={{ "--glow": lit !== null ? ECHO_COLORS[lit] : pressed ? ECHO_COLORS[pressed.tile] : "transparent" } as CSSProperties} data-phase={phase}>
        <div className={s.grid} data-phase={phase} key={`g${level}`} role="group" aria-label="Tiles">
          {Array.from({ length: TILES }, (_, i) => {
            const on = lit === i || pressed?.tile === i;
            const row = Math.floor(i / 3);
            const col = i % 3;
            const state = phase === "over" || phase === "retry" ? (i === wrong ? "wrong" : i === answerTile ? "answer" : undefined) : undefined;
            return (
              <button
                key={i}
                type="button"
                className={s.tile}
                style={{ "--c": ECHO_COLORS[i], "--i": i, "--d": row + col } as CSSProperties}
                data-lit={on}
                data-state={state}
                onPointerDown={(e) => {
                  e.preventDefault();
                  tap(i);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    tap(i);
                  }
                }}
                disabled={phase !== "repeat"}
                aria-label={`Tile ${i + 1}`}
              >
                <span className={s.face} aria-hidden />
                {on && <span key={flash} className={s.ripple} aria-hidden />}
              </button>
            );
          })}
        </div>
      </div>

      <div className={s.footer} aria-live="polite">
        <div className={s.pips} aria-hidden>
          {Array.from({ length: level }, (_, i) => (
            <span key={i} className={s.pip} data-done={i < progress || phase === "cleared"} />
          ))}
        </div>
        {phase === "cleared" && last ? (
          <PointsLine points={last.points} parts={[`${last.base} level ${last.level}`, `${last.bonus} tempo`]} multiplier={1} />
        ) : phase === "retry" ? (
          <span className={s.over} data-testid="echo-retry">
            <MissSound />
            {wrong === null ? "Too slow." : "Wrong tile."} Watch the sequence again, this was your spare life.
          </span>
        ) : phase === "over" ? (
          <span className={s.over}>
            <MissSound />
            You reached level {level}. {wrong === null ? `Keep tapping: each tap has ${TAP_TIMEOUT_MS / 1000} seconds.` : "The glowing tile was next."}
          </span>
        ) : (
          <span className={s.hint}>
            {phase === "watch" ? `Sequence of ${level}` : `${progress} of ${level}`}
            {LIVES > 1 && ` · ${lives > 1 ? "spare life ready" : "no spare life"}`}
          </span>
        )}
      </div>
    </div>
  );
}
