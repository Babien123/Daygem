"use client";

import { Fragment, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { ComboMeter } from "@/games/kit/Juice";
import { KnowledgeBurst } from "@/games/kit/knowledge-burst";
import { NumberPad, type PadKey, typeKey } from "@/games/kit/numbersKit";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import s from "./Formula.module.css";

type Phase = "ask" | "reveal";

export function FormulaGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ask");
  const [typed, setTyped] = useState("");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;

  const submit = useCallback(
    (value: number | null) => {
      if (phase !== "ask") return;
      const a = scoreAnswer(r, value, performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.right));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
    },
    [phase, r],
  );
  const submitRef = useRef(submit);
  submitRef.current = submit;

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => submitRef.current(null), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index]);

  const onKey = useCallback(
    (k: PadKey) => {
      if (phase !== "ask") return;
      if (k === "ok") {
        if (typed) submit(Number(typed));
        return;
      }
      setTyped((t) => typeKey(t, k, 4));
    },
    [phase, typed, submit],
  );

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      setTyped("");
      setPhase("ask");
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({ perfect: all.every((a) => a.right), score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    if (phase !== "reveal") return;
    const onDown = (e: KeyboardEvent) => {
      if (e.key === "Enter") next();
    };
    // Let the Enter that submitted the answer pass first.
    const id = window.setTimeout(() => window.addEventListener("keydown", onDown), 150);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("keydown", onDown);
    };
  }, [phase, next]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const streak = streakOf(answers, (x) => x.right);

  let prompt: ReactNode = "Work out the facts, then the sum";
  if (a?.right) prompt = <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} />;
  else if (a?.near) prompt = <PointsLine points={a.points} parts={["30 close"]} multiplier={1} />;
  else if (a)
    prompt = (
      <span className={s.bad}>
        <MissSound />
        {a.typed === null ? "Time's up" : `Not ${a.typed}`} · it was {r.answer}
      </span>
    );

  const shown = phase === "reveal";
  return (
    <div className={s.game} data-testid="formula" data-phase={phase} data-answer={r.answer} data-round={index}>
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={sumPoints(answers)} timer={phase === "ask" ? { key: `r${index}`, ms: ROUND_MS } : null} />
      <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
      <div className={s.sum} key={`s${index}`} data-terms={r.facts.length}>
        {r.facts.map((f, i) => (
          <Fragment key={f.label}>
            {i > 0 && (
              <span className={s.op} aria-label={r.ops[i - 1] === "×" ? "times" : r.ops[i - 1] === "+" ? "plus" : "minus"}>
                {r.ops[i - 1]}
              </span>
            )}
            <span className={s.fact} data-shown={shown || undefined} style={{ animationDelay: `${i * 90}ms` }}>
              <span className={s.label}>{f.label}</span>
              <span className={s.value} style={{ transitionDelay: `${i * 120}ms` }}>
                {shown ? f.value : "?"}
              </span>
            </span>
          </Fragment>
        ))}
      </div>
      <div className={s.answerRow} data-state={a ? (a.right ? "right" : a.near ? "near" : "wrong") : "typing"}>
        <span className={s.eq}>=</span>
        <span className={s.typed} data-testid="formula-typed">
          {phase === "ask" ? typed || <span className={s.caret}>…</span> : a?.typed ?? "—"}
        </span>
        {a?.right && <KnowledgeBurst />}
        {a && !a.right && <span className={s.correct}>{r.answer}</span>}
      </div>
      {phase === "ask" ? (
        <div className={s.padWrap}>
          <NumberPad onKey={onKey} okLabel="=" />
        </div>
      ) : (
        <div className={s.after}>
          <p className={s.working}>
            {r.facts.map((f, i) => (
              <Fragment key={f.label}>
                {i > 0 && ` ${r.ops[i - 1]} `}
                {f.value}
              </Fragment>
            ))}{" "}
            = {r.answer}
          </p>
          <button type="button" className={s.next} onClick={next} ref={focusNoScroll}>
            {index + 1 < ROUNDS ? "Next sum" : "See results"}
          </button>
        </div>
      )}
    </div>
  );
}
