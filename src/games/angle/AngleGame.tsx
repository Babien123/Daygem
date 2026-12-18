"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import type { GameViewProps } from "@/platform/types";
import { createRounds, type Guess, ROUNDS, scoreGuess, verdict } from "./logic";
import s from "./Angle.module.css";

const R = 42;
const rad = (d: number) => (d * Math.PI) / 180;
const pt = (deg: number, len: number) => [50 + Math.cos(rad(deg)) * len, 50 - Math.sin(rad(deg)) * len] as const;

function arcPath(start: number, sweep: number, r: number) {
  const [x0, y0] = pt(start, r);
  const [x1, y1] = pt(start + sweep, r);
  return `M50 50 L${x0} ${y0} A${r} ${r} 0 ${sweep > 180 ? 1 : 0} 0 ${x1} ${y1} Z`;
}

export function AngleGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [guess, setGuess] = useState(90);
  const [results, setResults] = useState<Guess[]>([]);
  const [phase, setPhase] = useState<"guess" | "reveal">("guess");
  const [sweep, setSweep] = useState(0);
  const resultsRef = useRef<Guess[]>([]);
  const start = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;

  useEffect(() => {
    if (!start.current) start.current = performance.now();
  }, []);

  const lock = () => {
    if (phase !== "guess") return;
    const g = scoreGuess(r, guess);
    resultsRef.current = [...resultsRef.current, g];
    setResults(resultsRef.current);
    setPhase("reveal");
  };

  // Animate the true angle sweeping open on reveal.
  useEffect(() => {
    if (phase !== "reveal") return setSweep(0);
    let raf = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      const k = Math.min(1, Math.max(0, now - t0) / 700);
      setSweep(r.deg * (1 - (1 - k) ** 3));
      if (k < 1) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [phase, r.deg]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      setIndex(index + 1);
      setGuess(index + 1 >= 4 ? 180 : 90);
      setPhase("guess");
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - start.current) });
  }, [index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "guess") {
        const max = index >= 4 ? 355 : 175;
        if (e.key === "ArrowRight" || e.key === "ArrowUp") setGuess((g) => Math.min(max, g + (e.shiftKey ? 10 : 1)));
        if (e.key === "ArrowLeft" || e.key === "ArrowDown") setGuess((g) => Math.max(5, g - (e.shiftKey ? 10 : 1)));
        if (e.key === "Enter") lock();
      } else if (e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase === "reveal" ? results[index] : undefined;
  const max = index >= 4 ? 355 : 175;
  const [ax, ay] = pt(r.start, R * r.armA);
  const [bx, by] = pt(r.start + r.deg, R * r.armB);
  const [gx, gy] = pt(r.start + guess, R * 0.9);

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={res ? <PointsLine points={res.points} parts={[verdict(res.off)]} multiplier={1} missText={`${res.off}° off`} /> : index === 4 ? "Now the big ones" : "How many degrees?"}
        score={sumPoints(results)}
        timer={null}
      />
      <div className={s.stage} data-testid="angle-stage" data-answer={r.deg}>
        <svg viewBox="0 0 100 100" className={s.svg} key={index}>
          <circle cx="50" cy="50" r={R + 4} className={s.dial} />
          {res && <path d={arcPath(r.start, sweep, 14)} className={s.trueArc} />}
          {res && <line x1="50" y1="50" x2={gx} y2={gy} className={s.guessArm} />}
          <line x1="50" y1="50" x2={ax} y2={ay} className={s.arm} />
          <line x1="50" y1="50" x2={bx} y2={by} className={s.arm} />
          <circle cx="50" cy="50" r="1.8" fill="#fff" />
        </svg>
        {res && (
          <div className={s.reveal}>
            <span className={`${s.big} num`}>{r.deg}°</span>
            <span className={s.yours}>you said {res.guess}°</span>
          </div>
        )}
      </div>
      <div className={s.control}>
        <span className={`${s.value} num`} data-testid="angle-guess">
          {guess}°
        </span>
        <input className={s.slider} type="range" min={5} max={max} value={guess} disabled={phase !== "guess"} onChange={(e) => setGuess(Number(e.target.value))} aria-label="Your estimate in degrees" />
        <div className={s.row}>
          <button type="button" className={s.nudge} onClick={() => setGuess(Math.max(5, guess - 1))} disabled={phase !== "guess"} aria-label="One degree less">
            −1
          </button>
          {phase === "guess" ? (
            <button type="button" className={s.go} onClick={lock}>
              Lock in {guess}°
            </button>
          ) : (
            <button type="button" className={s.go} onClick={next} ref={focusNoScroll}>
              {index + 1 < ROUNDS ? "Next angle" : "See results"} →
            </button>
          )}
          <button type="button" className={s.nudge} onClick={() => setGuess(Math.min(max, guess + 1))} disabled={phase !== "guess"} aria-label="One degree more">
            +1
          </button>
        </div>
      </div>
    </div>
  );
}
