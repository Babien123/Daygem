"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Compare, Setter, type Tone, tierOf } from "@/games/kit/estimation-kit";
import ui from "@/games/kit/EstimationUi.module.css";
import { GameHud, scrollGameIntoView, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, ROUND_MS, ROUNDS, roundKm, scoreGuess, toKm, toSlider } from "./logic";
import { Globe } from "./Globe";
import s from "./Ballpark.module.css";

type Phase = "guess" | "reveal";
const START = 0.5;
const show = (km: number) => Math.round(km).toLocaleString("en-US");
const MARKS = [100, 500, 1000, 5000, 20000].map((km) => ({ at: toSlider(km), text: km >= 1000 ? `${km / 1000}k` : `${km}` }));

function useCount(target: number, run: boolean) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!run) return setV(0);
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, Math.max(0, t - t0) / 1000);
      setV(target * (1 - (1 - p) ** 3));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, run]);
  return v;
}

export function BallparkGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("guess");
  const [v, setV] = useState(START);
  const [touched, setTouched] = useState(false);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const phaseRef = useRef<Phase>("guess");
  const vRef = useRef(START);
  const touchedRef = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const round = rounds[index]!;
  const last = index === ROUNDS - 1;

  const lockIn = useCallback(() => {
    if (phaseRef.current !== "guess") return;
    phaseRef.current = "reveal";
    const a = scoreGuess(round.km, touchedRef.current ? roundKm(toKm(vRef.current)) : null);
    answersRef.current = [...answersRef.current, a];
    setAnswers(answersRef.current);
    setPhase("reveal");
  }, [round]);

  useLayoutEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    vRef.current = START;
    touchedRef.current = false;
    setV(START);
    setTouched(false);
    phaseRef.current = "guess";
    setPhase("guess");
    const id = window.setTimeout(lockIn, ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index, lockIn]);

  const next = useCallback(() => {
    if (!last) {
      setIndex((i) => i + 1);
      scrollGameIntoView(rootRef.current);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({
      score: sumPoints(all),
      rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
      durationMs: Math.round(performance.now() - gameStart.current),
    });
  }, [last, onFinish]);

  const setSlider = (x: number) => {
    vRef.current = x;
    touchedRef.current = true;
    setV(x);
    setTouched(true);
  };

  const guessKm = roundKm(toKm(v));
  const ans = phase === "reveal" ? answers[index] : undefined;
  const counted = useCount(round.km, phase === "reveal");
  const tone: Tone = ans?.off == null ? "bad" : Math.abs(ans.off) <= 0.1 ? "good" : Math.abs(ans.off) <= 0.3 ? "near" : "bad";
  // One press of plus or minus: small steps while the distance is small.
  const nudge = (dir: -1 | 1) => setSlider(toSlider(guessKm + dir * (guessKm < 1000 ? 10 : guessKm < 5000 ? 50 : 100)));

  return (
    <div className={ui.game} ref={rootRef}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "guess" ? (
            "How far apart?"
          ) : (
            <PointsLine points={ans?.points ?? 0} parts={[ans?.off == null ? "no guess" : `${Math.abs(Math.round(ans.off * 100))}% ${ans.off > 0 ? "too far" : "too short"}`]} multiplier={1} missText="+0 · way off" />
          )
        }
        score={sumPoints(answers)}
        timer={phase === "guess" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      <div className={ui.split}>
        <div className={`${k.stage} ${ui.board} ${s.map}`} data-tier={ans ? tierOf(ans.points === 1000 ? "perfect" : tone) : undefined}>
          {ans?.points === 1000 && <span className={ui.flash} />}
          <Globe a={round.a} b={round.b} reveal={phase === "reveal"} />
        </div>
        <div className={ui.side}>
          <div className={ui.dock}>
            {ans ? (
              <Compare tone={tone} you={ans.guessKm ? show(ans.guessKm) : "–"} truth={show(counted)} unit="km" truthLabel="Real distance" />
            ) : (
              <Setter
                value={show(guessKm)}
                unit="km"
                at={v}
                min={0}
                max={1}
                step={0.001}
                onAt={setSlider}
                onStep={nudge}
                label="Your distance guess"
                less="Shorter"
                more="Longer"
                marks={MARKS}
                idle={!touched}
              />
            )}
          </div>
          {ans ? (
            <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
              {last ? "See results" : "Next"} →
            </button>
          ) : (
            <button type="button" className={k.next} onClick={lockIn} disabled={!touched}>
              Lock in
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
