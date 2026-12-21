"use client";

import { Spark } from "@/games/kit/Juice";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, panWeight, ROUNDS, scoreAnswer } from "./logic";
import { Scale, ShapeGlyph } from "./Scale";
import s from "./Counterweight.module.css";

type Phase = "think" | "reveal";

export function CounterweightGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed, difficulty), [seed, difficulty]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("think");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const phaseRef = useRef<Phase>("think");
  const roundStart = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const [settled, setSettled] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const round = rounds[index]!;

  const choose = useCallback(
    (pick: number | null) => {
      if (phaseRef.current !== "think") return;
      const answer = scoreAnswer(round, pick, performance.now() - roundStart.current, streakOf(answersRef.current, (a) => a.correct));
      answersRef.current = [...answersRef.current, answer];
      setAnswers(answersRef.current);
      phaseRef.current = "reveal";
      setPhase("reveal");
    },
    [round],
  );

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    roundStart.current = performance.now();
    phaseRef.current = "think";
    setPhase("think");
    // After a result the page may sit scrolled down; start each puzzle from the top.
    if (index > 0) scrollGameIntoView(rootRef.current);
    const id = window.setTimeout(() => choose(null), round.timeMs);
    return () => window.clearTimeout(id);
  }, [index, round, choose]);

  // Let the beam swing before it settles.
  useEffect(() => {
    if (phase !== "reveal") {
      setSettled(false);
      return;
    }
    nextRef.current?.focus({ preventScroll: true });
    const id = window.setTimeout(() => setSettled(true), 80);
    return () => window.clearTimeout(id);
  }, [phase]);

  const next = useCallback(() => {
    if (phaseRef.current !== "reveal") return;
    if (index + 1 < ROUNDS) setIndex(index + 1);
    else if (!finished.current) {
      finished.current = true;
      const all = answersRef.current;
      onFinish({ perfect: all.every((a) => a.correct),
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }
  }, [index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phaseRef.current === "think") {
        const i = "1234".indexOf(e.key);
        if (i >= 0) choose(round.choices[i]!);
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [round, choose, next]);

  const score = sumPoints(answers);
  const last = phase === "reveal" ? answers[answers.length - 1] : undefined;
  const streak = streakOf(answers, (a) => a.correct);

  // On reveal the right pan holds the circles you picked; the beam tips if they don't balance.
  const shown = last?.pick ?? null;
  const leftW = panWeight(round.question, round.weights);
  const tilt = last && settled ? (shown === null ? 0 : Math.max(-13, Math.min(13, (shown - leftW) * 3))) : 0;

  return (
    <div className={s.game} ref={rootRef}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={phase === "think" ? "Balance the last scale" : last?.correct ? "Balanced" : last?.pick === null ? "Out of time" : "Not balanced"}
        score={score}
        timer={phase === "think" ? { key: `t${index}`, ms: round.timeMs } : null}
      />

      <div className={s.clues} key={`c${index}`} data-count={round.clues.length}>
        {round.clues.map((c, i) => (
          <figure key={i} className={s.clue} style={{ animationDelay: `${i * 90}ms` }}>
            <Scale left={c.left} right={c.right} label={`Balanced scale ${i + 1}`} />
          </figure>
        ))}
      </div>

      <div className={s.question} data-phase={phase} data-correct={last?.correct}>
            {last?.correct && <Spark tone="good" sparks={14} spread={90} />}
        <span className={`eyebrow ${s.qLabel}`}>How many circles balance this?</span>
        <Scale
          left={round.question}
          right={shown !== null ? { circle: shown } : null}
          tilt={tilt}
          question
          label="Question scale"
        />
      </div>

      {phase === "think" ? (
        <div className={s.bottom}>
          <div className={s.choices} role="group" aria-label="Answers">
            {round.choices.map((c, i) => (
              <button key={`${index}-${c}`} type="button" className={s.choice} onClick={() => choose(c)} aria-label={`${c} circles`}>
                <span className="num">{c}</span>
                <svg viewBox="0 0 12 12" className={s.choiceGlyph} aria-hidden>
                  <ShapeGlyph shape="circle" x={6} y={6} />
                </svg>
                <span className={s.choiceKey} aria-hidden>
                  {i + 1}
                </span>
              </button>
            ))}
          </div>
          <span className={s.hint}>
            {streak >= 2 ? <span className={s.combo}>Combo × {comboMultiplier(streak).toFixed(1)}</span> : "Every scale above is perfectly balanced."}
          </span>
        </div>
      ) : (
        last && (
          <div className={s.result}>
            <div className={s.facts}>
              <div>
                <span className="eyebrow">Needed</span>
                <span className={`${s.fact} num`}>{round.answer}</span>
              </div>
              <div>
                <span className="eyebrow">You said</span>
                <span className={`${s.fact} num`} data-correct={last.correct}>
                  {last.pick ?? "—"}
                </span>
              </div>
            </div>
            <div className={s.resultRow}>
              <PointsLine
                points={last.points}
                parts={[`${last.base}`, `${last.bonus} speed`]}
                multiplier={last.multiplier}
                missText={last.pick === null ? "+0 · no answer" : "+0 · combo lost"}
              />
              <button type="button" className={s.next} onClick={next} ref={nextRef}>
                {index + 1 === ROUNDS ? "See results" : "Next"} <span aria-hidden>→</span>
              </button>
            </div>
          </div>
        )
      )}
    </div>
  );
}
