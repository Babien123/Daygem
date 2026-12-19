"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { audioNow, freqOf, pluck, unlockAudio } from "@/games/kit/audio";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps } from "@/platform/types";
import { type Answer, createRounds, degreeToSemis, LIVES, ROUNDS, scoreAnswer } from "./logic";
import s from "./Contour.module.css";

type Phase = "ready" | "listen" | "answer" | "result";
const LEVELS = ["Big leaps", "Five notes", "Small steps", "Quick and close"];

/** Points of a shape in a 100 x 60 box. */
function shapePoints(shape: readonly number[], hi: number) {
  const n = shape.length;
  return shape.map((d, i) => ({ x: 10 + (i * 80) / (n - 1), y: 52 - (d / Math.max(4, hi)) * 44 }));
}

export function ContourGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [results, setResults] = useState<Answer[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [lit, setLit] = useState(-1);
  const [playId, setPlayId] = useState(0);
  const resultsRef = useRef<Answer[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const timers = useRef<number[]>([]);
  const r = rounds[index]!;
  const lives = LIVES - results.filter((a) => !a.right).length;
  // All four shapes share one vertical scale, so heights compare honestly.
  const hi = Math.max(...r.options.flat());

  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clear, []);
  const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms));

  const play = useCallback(
    async (round = r, then: Phase = "answer") => {
      await unlockAudio();
      if (!gameStart.current) gameStart.current = performance.now();
      const t0 = audioNow() + 0.08;
      const step = round.noteMs / 1000;
      round.melody.forEach((d, i) => {
        pluck(freqOf(degreeToSemis(round.key, d)), { at: t0 + i * step, dur: step * 1.4, gain: 0.28 });
        later(80 + i * round.noteMs, () => setLit(i));
      });
      const end = 80 + round.melody.length * round.noteMs;
      later(end, () => setLit(-1));
      setPlayId((p) => p + 1);
      setPhase((p) => (p === "answer" || p === "result" ? p : "listen"));
      if (then === "answer")
        later(Math.max(0, end - 150), () =>
          setPhase((p) => {
            if (p === "listen") askedAt.current = performance.now();
            return p === "listen" ? "answer" : p;
          }),
        );
    },
    [r],
  );

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [onFinish]);

  const answer = (k: number) => {
    if (phase !== "answer") return;
    const ms = performance.now() - askedAt.current;
    clear();
    const right = k === r.answer;
    const a = scoreAnswer(right, ms, streakOf(resultsRef.current, (x) => x.right));
    resultsRef.current = [...resultsRef.current, a];
    setResults(resultsRef.current);
    setPicked(k);
    setLit(-1);
    setPhase("result");
    const out = resultsRef.current.filter((x) => !x.right).length >= LIVES || index + 1 >= ROUNDS;
    // A wrong pick replays the tune while its real shape lights up, note by note.
    if (!right) later(500, () => void play(r, "result"));
    later(right ? 1100 : 600 + r.melody.length * r.noteMs + 900, () => {
      if (out) return finish();
      setIndex(index + 1);
      setPicked(null);
      setLit(-1);
      setPhase("listen");
      void play(rounds[index + 1]!);
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "ready" && (e.key === " " || e.key === "Enter")) return void play();
      const k = Number(e.key) - 1;
      if (k >= 0 && k < 4) answer(k);
      if (e.key.toLowerCase() === "r" && phase === "answer") void play(r, "answer");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase === "result" ? results[index] : undefined;

  return (
    <div className={s.game} data-nofx>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Tune"
        prompt={res ? <PointsLine points={res.points} parts={["100 right", `${res.speed} speed`]} multiplier={res.mult} missText="Not that one" /> : phase === "ready" ? "Sound on" : "Which shape is it?"}
        score={sumPoints(results)}
        timer={null}
      />
      <div className={s.bar}>
        <span className={s.lives} role="img" aria-label={`${lives} lives`}>
          {Array.from({ length: LIVES }, (_, i) => (
            <span key={i} data-lost={i >= lives || undefined} />
          ))}
        </span>
        <span className={s.notes} aria-hidden>
          {r.melody.map((_, i) => (
            <span key={`${playId}-${i}`} data-on={lit === i || undefined} data-past={lit > i || undefined} />
          ))}
        </span>
        <span className={s.level}>{LEVELS[r.level]}</span>
      </div>

      <div className={s.grid} data-testid="contour-grid" data-answer={r.answer} data-phase={phase} data-result={res ? (res.right ? "right" : "wrong") : undefined}>
        {r.options.map((shape, k) => {
          const pts = shapePoints(shape, hi);
          const isAnswer = k === r.answer;
          const state = res ? (isAnswer ? "right" : k === picked ? "picked" : "dim") : undefined;
          const path = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
          return (
            <button key={`${index}-${k}`} type="button" className={s.card} data-state={state} data-testid={`contour-option-${k}`} disabled={phase !== "answer"} onClick={() => answer(k)}>
              <span className={s.num}>{k + 1}</span>
              <svg viewBox="0 0 100 60" className={s.svg} aria-hidden>
                {[16, 30, 44].map((y) => (
                  <line key={y} x1="4" x2="96" y1={y} y2={y} className={s.staff} />
                ))}
                <path d={path} className={s.line} pathLength={1} />
                {pts.map((p, i) => (
                  <circle key={i} cx={p.x} cy={p.y} r={state === "right" && lit === i ? 6 : 3.6} className={s.dot} data-on={(state === "right" && lit === i) || undefined} />
                ))}
              </svg>
            </button>
          );
        })}
      </div>

      {phase === "ready" ? (
        <button type="button" className={s.start} onClick={() => void play()} autoFocus>
          <span className={s.icon} aria-hidden>
            ♪
          </span>
          Tap to hear the first tune
        </button>
      ) : (
        <div className={s.footer}>
          <span className={s.hint}>Higher on the card is a higher note. Answer fast for a speed bonus.</span>
          <button type="button" className={s.again} onClick={() => void play(r, "answer")} disabled={phase !== "answer"}>
            ↺ Hear again
          </button>
        </div>
      )}
    </div>
  );
}
