"use client";

import { type CSSProperties, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { paint } from "@/components/play/palette";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, keptCombo, MAX_YEAR, MIN_YEAR, ROUND_MS, ROUNDS, scoreGuess, TICKS, tolerance, toSlider, toYear } from "./logic";
import { Drawing, pictureOf } from "./Picture";
import { Seal, type Tone } from "./Seal";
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
      const p = Math.min(1, Math.max(0, t - t0) / 700);
      setV(Math.round(from + (target - from) * (1 - (1 - p) ** 3)));
      if (p < 1) raf = requestAnimationFrame(step);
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
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const lastSlide = useRef(0);
  const [bursts, burst] = useBursts();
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
    if (a.points > 0) burst({ x: 50, y: 40, tone: a.bullseye ? "great" : a.closeness >= 0.75 ? "good" : "accent", sparks: a.bullseye ? 34 : 18, spread: a.bullseye ? 210 : 140 });
  }, [phase, r, burst]);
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
  const tone: Tone = !a || a.guess === null ? "off" : a.bullseye ? "bull" : a.closeness >= 0.75 ? "good" : a.closeness >= 0.4 ? "ok" : "off";
  /** Where a year sits on the timeline, 0 to 1. */
  const at = (y: number) => ({ ["--at" as string]: toSlider(y) }) as CSSProperties;
  const span = (from: number, to: number) => ({ ["--at" as string]: toSlider(Math.max(MIN_YEAR, from)), ["--to" as string]: toSlider(Math.min(MAX_YEAR, to)) }) as CSSProperties;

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
      <Miss>
        {a.guess === null ? "No guess" : "Too far off"} · it was {r.year}
      </Miss>
    );

  const offText = a?.off == null ? "No guess" : a.off === 0 ? "Bullseye!" : `${Math.abs(a.off)} year${Math.abs(a.off) === 1 ? "" : "s"} ${a.off > 0 ? "too late" : "too early"}`;
  const size = r.name.length > 38 ? "s" : r.name.length > 22 ? "m" : "l";

  return (
    <div className={s.game} data-testid="patent" data-phase={phase} data-year={r.year}>
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={sumPoints(answers)} timer={phase === "guess" ? { key: `t${index}`, ms: ROUND_MS } : null} />
      <div className={`${k.stage} ${s.board}`} data-tone={a ? tone : undefined}>
        <svg className={s.gears} viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden>
          {[
            [34, 40, 1],
            [376, 236, 1.5],
          ].map(([x, y, z]) => (
            <g key={x} transform={`translate(${x} ${y}) scale(${z})`}>
              <path className={s.gear} d="M-7-46H7L10-34 21-29 32-36 42-26 35-15 40-4 52-1V9L40 13 35 24 42 35 32 45 21 38 10 43 7 55H-7L-10 43-21 38-32 45-42 35-35 24-40 13-52 9V-1L-40-4-35-15-42-26-32-36-21-29-10-34ZM0-14A18 18 0 1 0 .1-14Z" fill="rgb(var(--room-tint))" fillRule="evenodd" opacity="0.28" />
            </g>
          ))}
        </svg>
        {!last && <span className={s.under} aria-hidden />}
        <div className={s.sheet} key={index} style={paint("blue")}>
          <div className={s.paper}>
            <svg className={s.grid} width="100%" height="100%" aria-hidden>
              <pattern id="patent-grid" width="22" height="22" patternUnits="userSpaceOnUse">
                <path d="M0 .5H22M.5 0V22" stroke="#fff" strokeWidth="1" opacity="0.16" />
              </pattern>
              <rect width="100%" height="100%" fill="url(#patent-grid)" />
            </svg>
            <div className={s.figure}>
              <span className={s.halo} aria-hidden />
              {/* The lines a draughtsman leaves: a circle, and how wide and how high. */}
              <svg className={s.measure} viewBox="0 0 140 140" fill="none" stroke="#fff" strokeLinecap="round" aria-hidden>
                <circle cx="70" cy="70" r="62" strokeWidth="1.6" strokeDasharray="1 5" />
                <path d="M4 26v88M0 26h8M0 114h8M26 137h88M26 133v7M114 133v7" strokeWidth="1.6" opacity="0.8" />
              </svg>
              <Drawing of={pictureOf(r.name)} className={s.drawing} />
            </div>
            <div className={s.text} data-size={size}>
              <span className={s.label}>Patent no. {String(index + 1).padStart(2, "0")}</span>
              <b className={s.name}>{r.name}</b>
              <span className={s.marks}>{r.marks}</span>
            </div>
          </div>
          <span className={s.fold} aria-hidden />
          {a && <Seal className={s.seal} tone={tone} year={shownYear} text={offText} />}
        </div>
        <Bursts bursts={bursts} />
      </div>

      <div className={s.timeline} data-phase={phase} data-tone={a ? tone : undefined}>
        <div className={s.lane}>
          <span className={s.bubble} style={at(year)} data-touched={touched} data-testid="patent-guess">
            {year}
          </span>
          <span className={s.pointer} style={at(year)} data-touched={touched} aria-hidden />
        </div>
        <div className={s.track}>
          <input
            type="range"
            min={0}
            max={1}
            step={0.0005}
            value={toSlider(year)}
            onChange={(e) => setYear(toYear(Number(e.target.value)))}
            className={k.range}
            style={{ ["--v" as string]: toSlider(year) }}
            disabled={phase !== "guess"}
            aria-label="Year"
            aria-valuetext={String(year)}
            data-testid="patent-slider"
          />
          {answers.slice(0, index).map((_, i) => (
            <span key={i} className={s.pin} style={at(rounds[i]!.year)} title={`${rounds[i]!.name}: ${rounds[i]!.year}`} />
          ))}
          {a && (
            <>
              <span className={s.band} style={span(r.year - tolerance(r.year), r.year + tolerance(r.year))} />
              {a.guess !== null && <span className={s.gap} style={span(Math.min(a.guess, r.year), Math.max(a.guess, r.year))} />}
              <span className={s.truth} style={at(r.year)} />
            </>
          )}
        </div>
        <div className={s.ticks} aria-hidden>
          {TICKS.map((t) => (
            <span key={t} style={at(t)}>
              {t}
            </span>
          ))}
          {a && (
            <>
              <span className={s.pointer} style={at(r.year)} data-up />
              <b className={s.bubble} style={at(r.year)} data-true>
                {r.year}
              </b>
            </>
          )}
        </div>
      </div>

      {phase === "guess" ? (
        <div className={s.set}>
          <button type="button" className={k.step} onClick={() => setYear(year - 1)} aria-label="One year earlier">
            −
          </button>
          <button type="button" className={k.next} onClick={lockIn} disabled={!touched}>
            Lock in {touched ? year : ""}
          </button>
          <button type="button" className={k.step} onClick={() => setYear(year + 1)} aria-label="One year later">
            +
          </button>
        </div>
      ) : (
        <div className={s.set}>
          <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
            {last ? "See results" : "Next invention"} →
          </button>
        </div>
      )}
      <p className={`${k.hint} ${s.hint}`}>
        Older dates forgive more years.<span className={k.keys}> Arrow keys nudge a year, with Shift ten.</span>
      </p>
    </div>
  );
}
