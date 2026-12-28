"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { FoldedNet, NetSvg } from "./Art";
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
  const stage = useRef<HTMLDivElement>(null);
  /** How much smaller the open net has to be drawn than the cube to fit on the board. */
  const [scale, setScale] = useState(0.6);
  const [bursts, burst] = useBursts();
  const r = rounds[index]!;

  const pick = useCallback(
    (i: number | null) => {
      if (phase !== "ask") return;
      const a = scoreAnswer(r, i, performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.correct));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      const box = stage.current?.querySelector<HTMLElement>("[data-room]");
      const side = box?.querySelector<HTMLElement>("[data-size]")?.offsetWidth;
      if (box && side) {
        const net = r.options[r.correct]!;
        const [w, h] = [Math.max(...net.map((q) => q.x)) + 1, Math.max(...net.map((q) => q.y)) + 1];
        setScale(Math.min((box.clientWidth * 0.86) / (w * side), (box.clientHeight * 0.88) / (h * side), 1));
      }
      setPhase("reveal");
      sfx.flip();
      if (a.correct) burst({ x: 50, y: 46, tone: a.multiplier >= 1.3 ? "great" : "good", sparks: 16, spread: 120 });
    },
    [phase, r, burst],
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
      const n = Number(e.key);
      if (phase === "ask" && n >= 1 && n <= 4) pick(n - 1);
      if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pick, next]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const lit = useMemo(() => visibleSquares(r.options[r.correct]!, r.shown), [r]);

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Cube"
        prompt={
          phase === "ask" ? (
            "Which net folds into this?"
          ) : a?.correct ? (
            <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <Miss>{a?.picked == null ? "Time's up" : "That one won't fold to it"}</Miss>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <div className={`${k.duo} ${s.duo}`} data-even>
        <div className={`${k.stage} ${s.stage}`} ref={stage} data-result={a ? (a.correct ? "right" : "wrong") : undefined} data-testid="net-stage" data-correct={r.correct} data-phase={phase}>
          <div key={`c${index}`} className={s.cubeWrap} data-room>
            <span className={s.size} data-size />
            <FoldedNet net={r.options[r.correct]!} shown={r.shown} lit={lit} open={phase === "reveal"} scale={scale} />
          </div>
          <span className={s.caption}>{phase === "ask" ? (r.letters ? "Letters face the right way too" : "Six colours, three in view") : "Ringed squares are the faces in view"}</span>
          <Bursts bursts={bursts} />
        </div>
        <div>
          <div className={s.options} key={`o${index}`}>
            {r.options.map((net, i) => {
              const state = phase === "ask" ? "idle" : i === r.correct ? "answer" : i === a?.picked ? "picked" : "dim";
              return (
                <button key={i} type="button" className={`${k.option} ${s.opt}`} data-state={state} onClick={() => pick(i)} disabled={phase !== "ask"} aria-label={`Net ${i + 1}`} style={{ "--n": i } as CSSProperties}>
                  <NetSvg net={net} lit={phase === "reveal" && i === r.correct ? lit : []} className={s.net} />
                  <span className={`${k.keycap} ${s.key}`}>{i + 1}</span>
                </button>
              );
            })}
          </div>
          <div className={s.foot}>
            {phase === "ask" ? (
              <p className={k.hint}>{r.letters ? "Faces that meet on the cube must meet when folded, with their letters the right way round." : "Faces that meet on the cube must meet when folded. Opposite faces never touch."}</p>
            ) : (
              <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
                {index + 1 < ROUNDS ? "Next cube" : "See results"} →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
