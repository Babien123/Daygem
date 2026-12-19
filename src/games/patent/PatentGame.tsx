"use client";

import { type CSSProperties, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { KnowledgeBurst } from "@/games/kit/knowledge-burst";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, keptCombo, MAX_YEAR, MIN_YEAR, ROUND_MS, ROUNDS, scoreGuess, TICKS, tolerance, toSlider, toYear } from "./logic";
import s from "./Patent.module.css";

const START = toSlider(1900);

function useCount(target: number, run: boolean) {
  const [v, setV] = useState(target);
  useEffect(() => {
    if (!run) return;
    let raf = 0;
    const from = target - Math.sign(target - 1900) * Math.min(60, Math.abs(target - 1900));
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, t - t0) / 700);
      setV(Math.round(from + (target - from) * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, run]);
  return v;
}

export function PatentGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"guess" | "reveal">("guess");
  const [year, setYearState] = useState(toYear(START));
  const [touched, setTouched] = useState(false);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const yearRef = useRef(toYear(START));
  const touchedRef = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const lastSlide = useRef(0);
  const r = rounds[index]!;
  const last = index === ROUNDS - 1;

  const setYear = (y: number) => {
    const v = Math.max(MIN_YEAR, Math.min(MAX_YEAR, Math.round(y)));
    yearRef.current = v;
    touchedRef.current = true;
    setYearState(v);
    setTouched(true);
    const now = performance.now();
    if (now - lastSlide.current > 45) {
      lastSlide.current = now;
      sfx.slide(toSlider(v));
    }
  };

  const lockIn = useCallback(() => {
    if (phase !== "guess") return;
    const a = scoreGuess(r, touchedRef.current ? yearRef.current : null, performance.now() - shownAt.current, streakOf(answersRef.current, keptCombo));
    answersRef.current = [...answersRef.current, a];
    setAnswers(answersRef.current);
    setPhase("reveal");
  }, [phase, r]);
  const lockRef = useRef(lockIn);
  lockRef.current = lockIn;

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => lockRef.current(), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index]);

  const next = useCallback(() => {
    if (!last) {
      const y = toYear(START);
      yearRef.current = y;
      touchedRef.current = false;
      setYearState(y);
      setTouched(false);
      setPhase("guess");
      setIndex(index + 1);
      scrollGameIntoView(rootRef.current);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [last, index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "guess") {
        const big = e.shiftKey ? 10 : 1;
        if (e.key === "ArrowLeft" || e.key === "-") {
          e.preventDefault();
          setYear(yearRef.current - big);
        } else if (e.key === "ArrowRight" || e.key === "+" || e.key === "=") {
          e.preventDefault();
          setYear(yearRef.current + big);
        } else if (e.key === "Enter" && touchedRef.current) lockIn();
      } else if (e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, lockIn, next]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const shownYear = useCount(r.year, phase === "reveal");
  const tone = !a || a.guess === null ? "off" : a.bullseye ? "bull" : a.closeness >= 0.75 ? "good" : a.closeness >= 0.4 ? "ok" : "off";
  const pos = (y: number) => `${toSlider(y) * 100}%`;

  let prompt: ReactNode = "What year?";
  if (a && a.points > 0)
    prompt = (
      <PointsLine
        points={a.points}
        parts={[`${Math.round(300 * a.closeness ** 1.3)} close`, ...(a.bullseye ? ["100 bullseye"] : []), ...(a.speed ? [`${a.speed} speed`] : [])]}
        multiplier={a.multiplier}
      />
    );
  else if (a)
    prompt = (
      <span className={s.bad}>
        <MissSound />
        {a.guess === null ? "No guess" : "Too far off"} · it was {r.year}
      </span>
    );

  const offText = a?.off == null ? "No guess" : a.off === 0 ? "Bullseye!" : `${Math.abs(a.off)} year${Math.abs(a.off) === 1 ? "" : "s"} ${a.off > 0 ? "too late" : "too early"}`;

  return (
    <div className={s.game} ref={rootRef} data-testid="patent" data-phase={phase} data-year={r.year}>
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={sumPoints(answers)} timer={phase === "guess" ? { key: `t${index}`, ms: ROUND_MS } : null} />
      <div className={s.card} key={`c${index}`} data-tone={a ? tone : undefined}>
        <span className={s.label}>Patent no. {String(index + 1).padStart(2, "0")}</span>
        <span className={s.name}>{r.name}</span>
        <span className={s.marks}>{r.marks}</span>
      </div>

      <div className={s.readout} data-phase={phase}>
        {phase === "guess" ? (
          <>
            <button type="button" className={s.step} onClick={() => setYear(year - 1)} aria-label="One year earlier">
              −
            </button>
            <span className={`${s.year} num`} data-touched={touched} data-testid="patent-guess">
              {year}
            </span>
            <button type="button" className={s.step} onClick={() => setYear(year + 1)} aria-label="One year later">
              +
            </button>
          </>
        ) : (
          <div className={s.result} data-tone={tone}>
            {a?.bullseye && <KnowledgeBurst sparks={16} />}
            <span className={`${s.year} num`} data-touched>
              {shownYear}
            </span>
            <span className={s.offText}>
              {offText}
              {a?.guess != null && !a.bullseye ? ` · you said ${a.guess}` : ""}
            </span>
          </div>
        )}
      </div>

      <div className={s.timeline}>
        <div className={s.track}>
          {answers.slice(0, phase === "reveal" ? index : answers.length).map((_, i) => (
            <span key={i} className={s.pin} style={{ left: pos(rounds[i]!.year) }} title={`${rounds[i]!.name}: ${rounds[i]!.year}`} />
          ))}
          {phase === "reveal" && a && (
            <>
              <span className={s.band} style={{ left: pos(Math.max(MIN_YEAR, r.year - tolerance(r.year))), right: `${100 - toSlider(Math.min(MAX_YEAR, r.year + tolerance(r.year))) * 100}%` }} />
              {a.guess !== null && (
                <span className={s.gap} style={{ left: pos(Math.min(a.guess, r.year)), right: `${100 - toSlider(Math.max(a.guess, r.year)) * 100}%` }} />
              )}
              {a.guess !== null && <span className={s.guessMark} style={{ left: pos(a.guess) }} />}
              <span className={s.trueMark} style={{ left: pos(r.year) } as CSSProperties} />
            </>
          )}
        </div>
        {phase === "guess" && (
          <input
            type="range"
            min={0}
            max={1}
            step={0.0005}
            value={toSlider(year)}
            onChange={(e) => setYear(toYear(Number(e.target.value)))}
            className={s.slider}
            aria-label="Year"
            data-testid="patent-slider"
          />
        )}
        <div className={s.ticks} aria-hidden>
          {TICKS.map((t) => (
            <span key={t} style={{ left: pos(t) }}>
              {t}
            </span>
          ))}
        </div>
      </div>

      {phase === "guess" ? (
        <button type="button" className={s.go} onClick={lockIn} disabled={!touched}>
          Lock in {touched ? year : ""}
        </button>
      ) : (
        <button type="button" className={s.go} onClick={next} autoFocus>
          {last ? "See results" : "Next invention"} →
        </button>
      )}
      <p className={s.hint}>The recent past gets more room on the timeline. Older dates forgive more years. Arrow keys nudge a year (Shift for ten).</p>
    </div>
  );
}
