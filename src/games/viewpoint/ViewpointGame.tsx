"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { Outline, Stack } from "./Art";
import { type Answer, createRounds, ROUND_MS, ROUNDS, scoreAnswer, type Side } from "./logic";
import s from "./Viewpoint.module.css";

const WHERE: Record<Side, string> = { south: "front left", east: "front right", north: "back right", west: "back left" };

export function ViewpointGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed, difficulty), [seed, difficulty]);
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
      const n = Number(e.key);
      if (phase === "ask" && n >= 1 && n <= 4) pick(n - 1);
      if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pick, next]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const tone = a ? (a.correct ? "right" : "wrong") : "idle";
  const back = r.side === "north" || r.side === "west";

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Stack"
        prompt={
          phase === "ask" ? (
            "What does the eye see?"
          ) : a?.correct ? (
            <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <Miss>{a?.picked == null ? "Time's up" : "Not from there"}</Miss>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <div className={k.duo}>
        <div className={`${k.stage} ${s.stage}`} data-tone={tone} data-testid="viewpoint-stage" data-correct={r.correct} data-phase={phase}>
          <Stack key={`s${index}`} heights={r.heights} side={r.side} open={phase === "reveal"} className={s.stack} />
          <span className={s.badge} data-back={back || undefined} key={`b${index}`}>
            Eye at the {WHERE[r.side]}
          </span>
        </div>
        <div>
          <div className={s.options} key={`o${index}`}>
            {r.options.map((cols, i) => {
              const state = phase === "ask" ? "idle" : i === r.correct ? "answer" : i === a?.picked ? "picked" : "dim";
              return (
                <button key={i} type="button" className={`${k.option} ${s.opt}`} data-state={state} onClick={() => pick(i)} disabled={phase !== "ask"} aria-label={`Outline ${i + 1}`} style={{ "--n": i } as CSSProperties}>
                  <Outline cols={cols} maxH={r.maxH} className={s.outline} />
                  <span className={`${k.keycap} ${s.key}`}>{i + 1}</span>
                </button>
              );
            })}
          </div>
          <div className={s.foot}>
            {phase === "ask" ? (
              <p className={k.hint}>{back ? "From behind, left and right swap." : "Each column of the outline is the tallest in that line."}</p>
            ) : (
              <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
                {index + 1 < ROUNDS ? "Next stack" : "See results"} →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
