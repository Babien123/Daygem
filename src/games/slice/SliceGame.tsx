"use client";

import { useCallback, useEffect, useMemo } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { useQuizRounds } from "@/games/kit/spatial-quiz";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps } from "@/platform/types";
import { cutName, Glass, Shape } from "./Glass";
import { type Answer, createRounds, ROUNDS, scoreAnswer } from "./logic";
import s from "./Slice.module.css";

export function SliceGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed, difficulty), [seed, difficulty]);
  const [bursts, burst] = useBursts();
  const quiz = useQuizRounds<Answer>({ count: ROUNDS, roundMs: (i) => rounds[i]!.ms, onTimeout: () => pick(null), onFinish });
  const { index, phase, answer: a } = quiz;
  const r = rounds[index]!;

  const pick = useCallback(
    (i: number | null) => {
      if (phase !== "ask") return;
      const res = scoreAnswer(r, i, quiz.elapsed(), quiz.streak());
      quiz.record(res);
      if (res.correct) burst({ x: 50, y: 45, tone: res.multiplier > 1.2 ? "great" : "good", sparks: 12 });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [phase, r, quiz.record],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (phase === "ask" && n >= 1 && n <= 4) pick(n - 1);
      if (phase === "reveal" && e.key === "Enter") quiz.next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pick, quiz]);

  const tone = a ? (a.correct ? "right" : "wrong") : "idle";

  return (
    <div className={s.game} data-testid="slice" data-phase={phase} data-correct={r.correct} data-round={index}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Solid"
        prompt={
          phase === "ask" ? (
            "What shape is the cut?"
          ) : a?.correct ? (
            <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <Miss>{a?.picked == null ? "Time's up" : "Not quite"}</Miss>
          )
        }
        score={quiz.score}
        timer={phase === "ask" ? { key: `t${index}`, ms: r.ms } : null}
      />
      <div className={k.duo}>
        <div className={`${k.stage} ${s.stage}`} data-tone={tone}>
          <Glass key={index} r={r} reveal={phase === "reveal"} />
          {phase === "ask" ? <span className={s.name}>{r.label}</span> : <span className={s.verdict}>The cut is {cutName(r)}</span>}
          <Bursts bursts={bursts} />
        </div>
        <div className={s.side}>
          <p className={`${k.hint} ${s.ask}`}>Seen face on, the cut is…</p>
          <div className={s.options} key={`o${index}`}>
            {r.options.map((o, i) => {
              const state = phase === "ask" ? undefined : i === r.correct ? "answer" : i === a?.picked ? "picked" : "dim";
              return (
                <button key={i} type="button" className={`${k.option} ${s.option}`} data-state={state} data-testid="slice-option" onClick={() => pick(i)} disabled={phase !== "ask"} aria-label={`Shape ${i + 1}`}>
                  <Shape poly={o} />
                  <span className={`${k.keycap} ${s.key}`}>{i + 1}</span>
                </button>
              );
            })}
          </div>
          <div className={s.foot}>
            {phase === "ask" ? (
              <p className={k.hint}>Imagine turning the cut face square to you.</p>
            ) : (
              <button type="button" className={k.next} onClick={quiz.next} ref={focusNoScroll} data-testid="next">
                {index + 1 < ROUNDS ? "Next solid" : "See results"} →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
