"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EstimationVerdict } from "@/games/kit/EstimationVerdict";
import { judgedParts } from "@/games/kit/estimationScore";
import ui from "@/games/kit/EstimationUi.module.css";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { COLOUR_HEX, createRounds, exactShare, type Guess, ROUNDS, scoreGuess, sortedLayout, VIEW_H, VIEW_W } from "./logic";
import s from "./Blend.module.css";

type Phase = "show" | "guess" | "reveal";

export function BlendGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("show");
  const [value, setValue] = useState(50);
  const [touched, setTouched] = useState(false);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [sorted, setSorted] = useState(false);
  const guessesRef = useRef<Guess[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const lastSlide = useRef(0);
  const r = rounds[index]!;
  const layout = useMemo(() => sortedLayout(r), [r]);

  useEffect(() => {
    if (!gameStart.current) gameStart.current = performance.now();
    const id = window.setTimeout(() => {
      askedAt.current = performance.now();
      setPhase("guess");
    }, r.showMs);
    return () => window.clearTimeout(id);
  }, [index, r.showMs]);

  // Sort the dots a beat after the reveal starts.
  useEffect(() => {
    if (phase !== "reveal") return;
    const id = window.setTimeout(() => setSorted(true), 380);
    return () => window.clearTimeout(id);
  }, [phase]);

  const lock = useCallback(() => {
    if (phase !== "guess" || !touched) return;
    const g = scoreGuess(r, value, performance.now() - askedAt.current, streakOf(guessesRef.current, (x) => x.kept));
    guessesRef.current = [...guessesRef.current, g];
    setGuesses(guessesRef.current);
    setSorted(false);
    setPhase("reveal");
  }, [phase, touched, r, value]);

  const next = useCallback(() => {
    if (phase !== "reveal") return;
    if (index + 1 < ROUNDS) {
      setPhase("show");
      setTouched(false);
      setSorted(false);
      setValue(50);
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = guessesRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [phase, index, onFinish]);

  const set = (v: number) => {
    const c = Math.max(0, Math.min(100, Math.round(v)));
    setTouched(true);
    setValue(c);
    const t = performance.now();
    if (t - lastSlide.current > 40) {
      lastSlide.current = t;
      sfx.slide(c / 100);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "guess") {
        if (e.key === "ArrowRight" || e.key === "ArrowUp") set(value + (e.shiftKey ? 10 : 1));
        if (e.key === "ArrowLeft" || e.key === "ArrowDown") set(value - (e.shiftKey ? 10 : 1));
        if (e.key === "Enter") lock();
      } else if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase === "reveal" ? guesses[index] : undefined;
  const truth = exactShare(r);
  const others = r.colours === 3 ? "gold and teal" : "gold";

  let prompt: ReactNode;
  if (res)
    prompt = res.points > 0 ? <PointsLine points={res.points} parts={judgedParts(res)} multiplier={res.multiplier} /> : <PointsLine points={0} parts={[]} multiplier={1} missText="+0 · way off" />;
  else if (phase === "show") prompt = r.violetScale !== 1 ? "Count, not area" : r.colours === 3 ? "Three colours now" : "Take it in…";
  else
    prompt = (
      <span>
        What % is <span className={s.violet}>violet</span>?
      </span>
    );

  const bar = { x: 8, w: VIEW_W - 16, y: 90 };

  return (
    <div className={ui.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={prompt}
        score={sumPoints(guesses)}
        timer={phase === "show" ? { key: `s${index}`, ms: r.showMs, tone: "accent" } : null}
      />
      <div className={`${ui.stage} ${s.stage}`} data-testid="blend-stage" data-phase={phase} data-percent={truth.toFixed(1)} data-tier={res?.tier}>
        <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className={s.svg} key={index} aria-hidden data-sorted={sorted || undefined}>
          {r.dots.map((d, k) => {
            const p = sorted ? layout[k]! : d;
            return (
              <circle
                key={k}
                r={sorted ? Math.min(d.r, 3.1) : d.r}
                fill={COLOUR_HEX[d.c]}
                className={s.dot}
                data-c={d.c}
                style={{ transform: `translate(${p.x}px, ${p.y}px)`, transitionDelay: sorted ? `${(k % 23) * 12}ms` : "0ms", animationDelay: `${(k % 17) * 14}ms` }}
              />
            );
          })}
          {res && sorted && (
            <g className={s.result}>
              <rect x={bar.x} y={bar.y} width={bar.w} height={4} rx={2} className={s.track} />
              <rect x={bar.x} y={bar.y} width={(bar.w * truth) / 100} height={4} rx={2} className={s.fill} />
              <g transform={`translate(${bar.x + (bar.w * res.guess) / 100} ${bar.y + 2})`} className={s.mark}>
                <circle r={3.4} />
              </g>
              <text x={Math.max(22, Math.min(VIEW_W - 22, bar.x + (bar.w * truth) / 100))} y={bar.y - 3} textAnchor="middle" className={s.label}>
                {truth.toFixed(1).replace(/\.0$/, "")}% violet
              </text>
            </g>
          )}
        </svg>
        {phase === "guess" && <span className={s.gone}>Gone. What share was violet?</span>}
        {res && <EstimationVerdict tier={res.tier} detail={`you ${res.guess}% · ${Math.abs(res.signed).toFixed(1)} pts ${res.signed < 0 ? "under" : "over"}`} place="center" />}
      </div>

      {!res ? (
        <div className={s.controls} data-off={phase !== "guess" || undefined}>
          <div className={s.readout}>
            <button type="button" className={s.nudge} onClick={() => set(value - 1)} disabled={phase !== "guess"} aria-label="One less">
              −
            </button>
            <span className={`${s.value} num`} data-touched={touched} data-testid="blend-value">
              {value}
              <small>%</small>
            </span>
            <button type="button" className={s.nudge} onClick={() => set(value + 1)} disabled={phase !== "guess"} aria-label="One more">
              +
            </button>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={value}
            onChange={(e) => set(Number(e.target.value))}
            className={s.slider}
            style={{ ["--v" as string]: `${value}%` }}
            disabled={phase !== "guess"}
            onPointerDown={() => phase === "guess" && setTouched(true)}
            aria-label="Violet share in percent"
            data-testid="blend-slider"
          />
          <button type="button" className={ui.go} onClick={lock} disabled={phase !== "guess" || !touched}>
            {touched ? `Lock in ${value}%` : "Slide to guess"}
          </button>
        </div>
      ) : (
        <div className={ui.footer}>
          <div className={ui.compare}>
            <div>
              <span className="eyebrow">You</span>
              <span className={ui.compareNum} data-you>
                {res.guess}%
              </span>
            </div>
            <div>
              <span className="eyebrow">Violet</span>
              <span className={ui.compareNum} data-real>
                {r.violet}/{r.dots.length}
              </span>
            </div>
          </div>
          <button type="button" className={ui.go} onClick={next} autoFocus>
            {index + 1 < ROUNDS ? "Next field" : "See results"} →
          </button>
        </div>
      )}
      {!res && <p className={ui.hint}>Violet against {others} · {r.dots.length} dots</p>}
    </div>
  );
}
