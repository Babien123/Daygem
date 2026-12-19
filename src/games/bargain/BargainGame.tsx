"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { Burst } from "@/games/kit/numbersKit";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createQuestions, ROUND_MS_BY, ROUNDS, scoreAnswer } from "./logic";
import s from "./Bargain.module.css";

export function BargainGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const qs = useMemo(() => createQuestions(seed, difficulty), [seed, difficulty]);
  const ROUND_MS = ROUND_MS_BY[difficulty];
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [burst, setBurst] = useState(0);
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const q = qs[index]!;
  const a = answers.length > index ? answers[index] : undefined;

  const pick = useCallback(
    (k: number | null) => {
      if (answersRef.current.length > index) return;
      const res = scoreAnswer(q, k, performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.right), ROUND_MS);
      answersRef.current = [...answersRef.current, res];
      setAnswers(answersRef.current);
      if (res.right) setBurst((b) => b + 1);
    },
    [q, index, ROUND_MS],
  );
  const pickRef = useRef(pick);
  pickRef.current = pick;

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => pickRef.current(null), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index, ROUND_MS]);

  const next = useCallback(() => {
    if (answersRef.current.length <= index) return;
    if (index + 1 < ROUNDS) return setIndex(index + 1);
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);
  const nextRef = useRef(next);
  nextRef.current = next;

  // Move on by itself after a moment; a wrong answer stays up longer so the working can be read.
  useEffect(() => {
    if (!a) return;
    const id = window.setTimeout(() => nextRef.current(), a.right ? 1500 : 2800);
    return () => window.clearTimeout(id);
  }, [a]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (a) {
        if (e.key === "Enter" || e.key === " ") next();
        return;
      }
      const k = Number(e.key);
      if (k >= 1 && k <= q.options.length) pick(k - 1);
      if (q.kind === "deal" && e.key === "ArrowLeft") pick(0);
      if (q.kind === "deal" && e.key === "ArrowRight") pick(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [a, next, pick, q]);

  const deal = q.kind === "deal";

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          !a ? (
            "Quick, in your head"
          ) : a.picked === null ? (
            <span className={s.bad}>
              <MissSound />
              Time&apos;s up
            </span>
          ) : (
            <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} missText="Not quite · +0" />
          )
        }
        score={sumPoints(answers)}
        timer={!a ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <div className={s.tag} key={`q${index}`} data-testid="bargain-question" data-kind={q.kind} data-answer={q.answer} data-result={a ? (a.right ? "right" : "wrong") : undefined}>
        <Burst k={burst} />
        <span className={s.hole} aria-hidden />
        <span className={s.label}>{q.tag}</span>
        <p className={s.text}>{q.text}</p>
        <p className={s.why} data-show={a ? true : undefined}>
          {a ? q.why : "\u00a0"}
        </p>
      </div>
      <div className={s.options} data-deal={deal || undefined} data-testid="bargain-options">
        {q.options.map((o, k) => {
          const state = !a ? undefined : k === q.answer ? "right" : k === a.picked ? "wrong" : "dim";
          const d = q.deals?.[k];
          return (
            <button
              key={`${index}-${k}`}
              type="button"
              className={s.option}
              data-state={state}
              style={{ animationDelay: `${k * 45}ms` }}
              onPointerDown={(e) => {
                if (e.pointerType === "mouse" && e.button !== 0) return;
                e.preventDefault();
                if (!a) pick(k);
                else next();
              }}
              onClick={(e) => e.detail === 0 && (a ? next() : pick(k))}
              aria-label={o}
            >
              {d ? (
                <>
                  <span className={s.pack} aria-hidden>
                    {Array.from({ length: d.qty }, (_, i) => (
                      <span key={i} />
                    ))}
                  </span>
                  <span className={s.price}>{o}</span>
                </>
              ) : (
                <span className={s.price}>{o}</span>
              )}
              {state === "right" && <span className={s.stamp}>✓</span>}
              {state === "wrong" && <span className={`${s.stamp} ${s.stampBad}`}>✕</span>}
              <span className={s.key}>{deal ? (k === 0 ? "←" : "→") : k + 1}</span>
            </button>
          );
        })}
      </div>
      <p className={s.hint}>{a ? "Tap anywhere on the options to go on" : deal ? "Work out the price per item" : "One of these is right, the others are classic slips"}</p>
    </div>
  );
}
