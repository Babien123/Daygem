"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createRounds, type Guess, guessAt, posOf, ROUNDS, scoreGuess, SHOW_MS } from "./logic";
import s from "./Swarm.module.css";

type Phase = "show" | "guess" | "reveal";

export function SwarmGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("show");
  const [v, setV] = useState(posOf(100));
  const [touched, setTouched] = useState(false);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [shown, setShown] = useState(0);
  const guessesRef = useRef<Guess[]>([]);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;
  const guess = guessAt(v);

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    setPhase("show");
    setTouched(false);
    const id = window.setTimeout(() => setPhase("guess"), SHOW_MS + 300);
    return () => window.clearTimeout(id);
  }, [index]);

  // Count-up of the real number on reveal.
  useEffect(() => {
    if (phase !== "reveal") return;
    const start = performance.now();
    let raf = 0;
    const tick = () => {
      const t = Math.min(1, (performance.now() - start) / 900);
      setShown(Math.round(r.count * (1 - (1 - t) ** 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, r.count]);

  const lockIn = useCallback(() => {
    if (phase !== "guess") return;
    const g = scoreGuess(guess, r.count);
    guessesRef.current = [...guessesRef.current, g];
    setGuesses(guessesRef.current);
    setPhase("reveal");
  }, [phase, guess, r.count]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      setPhase("show");
      setTouched(false);
      return setIndex(index + 1);
    }
    if (finished.current) return;
    finished.current = true;
    const all = guessesRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  const nudge = (k: number) => {
    setTouched(true);
    setV((x) => Math.max(0, Math.min(1, posOf(Math.max(5, guessAt(x) + k)))));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter") phase === "guess" ? touched && lockIn() : phase === "reveal" && next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, touched, lockIn, next]);

  const res = phase === "reveal" ? guesses[index] : undefined;
  const tone = res ? (res.points >= 700 ? "good" : res.points >= 300 ? "ok" : "off") : undefined;
  const step = guess < 50 ? 1 : guess < 200 ? 5 : 10;

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={res ? <PointsLine points={res.points} parts={[`${Math.abs(Math.round(res.off * 100))}% ${res.off < 0 ? "under" : "over"}`]} multiplier={1} missText="+0 · way off" /> : phase === "show" ? "Quick, how many?" : "How many lights were there?"}
        score={sumPoints(guesses)}
        timer={phase === "show" ? { key: `t${index}`, ms: SHOW_MS, tone: "accent" } : null}
      />

      <div className={s.field} data-phase={phase} data-tone={tone} data-testid="swarm-field" data-count={r.count}>
        <svg viewBox="0 0 160 100" className={s.svg} key={`f${index}`} aria-hidden>
          {r.dots.map((d, k) => (
            <circle key={k} cx={d.x * 1.6} cy={d.y} r={d.r} style={{ ["--dx" as string]: `${d.dx}px`, ["--dy" as string]: `${d.dy}px`, animationDelay: `${d.delay}ms` }} />
          ))}
        </svg>
        {phase === "guess" && <span className={s.gone}>Gone. Your estimate?</span>}
        {phase === "reveal" && (
          <div className={s.truth}>
            <span className="eyebrow">There were</span>
            <span className={`${s.truthNum} num`}>{shown}</span>
          </div>
        )}
      </div>

      {!res ? (
        <div className={s.controls} data-disabled={phase !== "guess" || undefined}>
          <div className={s.readout}>
            <button type="button" className={s.nudge} onClick={() => nudge(-step)} disabled={phase !== "guess"} aria-label="Fewer">
              −
            </button>
            <span className={`${s.value} num`} data-touched={touched}>
              {guess}
            </span>
            <button type="button" className={s.nudge} onClick={() => nudge(step)} disabled={phase !== "guess"} aria-label="More">
              +
            </button>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.001}
            value={v}
            onChange={(e) => {
              setTouched(true);
              setV(Number(e.target.value));
            }}
            className={s.slider}
            disabled={phase !== "guess"}
            aria-label="Your estimate"
          />
          <div className={s.scale} aria-hidden>
            {[10, 50, 100, 250, 500, 1000].map((k) => (
              <span key={k} style={{ left: `${posOf(k) * 100}%` }}>
                {k}
              </span>
            ))}
          </div>
          <button type="button" className={s.go} onClick={lockIn} disabled={phase !== "guess" || !touched}>
            Lock in
          </button>
        </div>
      ) : (
        <div className={s.reveal} data-tone={tone}>
          <div className={s.compare}>
            <div>
              <span className="eyebrow">You said</span>
              <span className={`${s.big} num`}>{res.guess}</span>
            </div>
            <div>
              <span className="eyebrow">Real</span>
              <span className={`${s.big} num`}>{r.count}</span>
            </div>
          </div>
          <button type="button" className={s.go} onClick={next} ref={focusNoScroll}>
            {index + 1 < ROUNDS ? "Next swarm" : "See results"} →
          </button>
        </div>
      )}
    </div>
  );
}
