"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { CubeSvg, NetSvg } from "./Art";
import { type Answer, createRounds, ROUND_MS, ROUNDS, scoreAnswer, visibleSquares } from "./logic";
import s from "./Net.module.css";

export function NetGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"ask" | "reveal">("ask");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;

  const pick = useCallback(
    (i: number | null) => {
      if (phase !== "ask") return;
      const a = scoreAnswer(r, i, performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.correct));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
    },
    [phase, r],
  );
  const pickRef = useRef(pick);
  pickRef.current = pick;

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => pickRef.current(null), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      setPhase("ask");
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = Number(e.key);
      if (phase === "ask" && k >= 1 && k <= 4) pick(k - 1);
      if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pick, next]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const lit = useMemo(() => visibleSquares(r.options[r.correct]!, r.shown), [r]);

  return (
    <div className={s.game} data-wide>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Cube"
        prompt={
          phase === "ask" ? (
            r.letters ? "Letters face the right way too" : "Which net folds into this?"
          ) : a?.correct ? (
            <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <span className={s.bad}>
              <MissSound />
              {a?.picked == null ? "Time's up" : "That one won't fold to it"}
            </span>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <div className={s.play}>
        <div className={s.stage} data-result={a ? (a.correct ? "right" : "wrong") : undefined} data-testid="net-stage" data-correct={r.correct} data-phase={phase}>
          <div key={`c${index}`} className={s.cubeWrap}>
            <CubeSvg shown={r.shown} className={s.cube} />
          </div>
          <span className={s.caption}>{phase === "ask" ? (r.letters ? "Six letters, three in view" : "Six colours, three in view") : "Ringed squares are the faces in view"}</span>
        </div>
        <div className={s.options} key={`o${index}`}>
          {r.options.map((net, i) => {
            const state = phase === "ask" ? "idle" : i === r.correct ? "answer" : i === a?.picked ? "picked" : "dim";
            return (
              <button key={i} type="button" className={s.opt} data-state={state} onClick={() => pick(i)} disabled={phase !== "ask"} aria-label={`Net ${i + 1}`} style={{ animationDelay: `${120 + i * 60}ms` }}>
                <NetSvg net={net} lit={phase === "reveal" && i === r.correct ? lit : []} className={s.net} />
                <span className={s.key}>{i + 1}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className={s.footer}>
        <span className={s.hint}>{phase === "ask" ? "Faces that meet on the cube must meet when folded. Opposite faces never touch." : a?.correct ? "It folds up exactly." : "The green net folds into this cube."}</span>
        {phase === "reveal" && (
          <button type="button" className={s.next} onClick={next} autoFocus>
            {index + 1 < ROUNDS ? "Next cube" : "See results"} →
          </button>
        )}
      </div>
    </div>
  );
}
