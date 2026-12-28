"use client";

import { Fragment, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { paint } from "@/components/play/palette";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { NumberPad, type PadKey, typeKey } from "@/games/kit/numbersKit";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import { Drawing, hueOf, pictureOf } from "./Picture";
import s from "./Formula.module.css";

type Phase = "ask" | "reveal";

const SIGN = { "+": "M20 9v22M9 20h22", "−": "M9 20h22", "×": "M11.5 11.5l17 17M28.5 11.5l-17 17" };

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
  const [bursts, burst] = useBursts();
  const r = rounds[index]!;

  const submit = useCallback(
    (value: number | null) => {
      if (phase !== "ask") return;
      const a = scoreAnswer(r, value, performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.right));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
      if (a.right) burst({ x: 50, y: 86, tone: a.multiplier >= 1.5 ? "great" : "good", sparks: 20, spread: 130 });
    },
    [phase, r, burst],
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
    (key: PadKey) => {
      if (phase !== "ask") return;
      if (key === "ok") {
        if (typed) submit(Number(typed));
        return;
      }
      setTyped((t) => typeKey(t, key, 4));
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
      <Miss>
        {a.typed === null ? "Time's up" : `Not ${a.typed}`} · it was {r.answer}
      </Miss>
    );

  const shown = phase === "reveal";
  const words = (op: string) => (op === "×" ? "times" : op === "+" ? "plus" : "minus");
  return (
    <div className={s.game} data-testid="formula" data-phase={phase} data-answer={r.answer} data-round={index}>
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={sumPoints(answers)} timer={phase === "ask" ? { key: `r${index}`, ms: ROUND_MS } : null} wins={answers.map((x) => x.right)} />
      <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
      <div className={k.duo}>
        <div className={`${k.stage} ${s.board}`} data-state={a ? (a.right ? "right" : a.near ? "near" : "wrong") : "ask"}>
          <span className={s.glow} aria-hidden />
          <div className={s.sum} key={`s${index}`} data-terms={r.facts.length}>
            {r.facts.map((f, i) => {
              const picture = pictureOf(f.label);
              return (
                <Fragment key={f.label}>
                  {i > 0 && (
                    <span className={s.op} role="img" aria-label={words(r.ops[i - 1]!)} style={{ animationDelay: `${i * 110 + 160}ms` }}>
                      <svg viewBox="0 0 40 40" aria-hidden>
                        <path d={SIGN[r.ops[i - 1]!]} stroke="#fff" strokeWidth="6.5" strokeLinecap="round" />
                      </svg>
                    </span>
                  )}
                  <span className={s.fact} data-shown={shown || undefined} data-long={f.label.length > 40 || undefined} style={{ ...paint(hueOf(picture)), animationDelay: `${i * 110}ms` }}>
                    <span className={s.art}>
                      <Drawing of={picture} />
                    </span>
                    <span className={s.label}>{f.label}</span>
                    <span className={s.value} key={shown ? "v" : "q"} style={{ animationDelay: `${i * 130}ms` }}>
                      {shown ? f.value : "?"}
                    </span>
                  </span>
                </Fragment>
              );
            })}
          </div>
          <div className={s.answer}>
            <svg className={s.eq} viewBox="0 0 40 40" aria-label="equals">
              <path d="M8 14h24M8 27h24" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
            </svg>
            <span className={s.plate}>
              <span className="num" data-testid="formula-typed">
                {phase === "ask" ? typed : (a?.typed ?? "–")}
              </span>
              {phase === "ask" && <i className={s.caret} aria-hidden />}
            </span>
            {a && !a.right && <span className={`${s.correct} num`}>{r.answer}</span>}
          </div>
          <Bursts bursts={bursts} />
        </div>

        <div className={s.side}>
          {/* The pad stays in its place while the answer shows, so the board does not jump. */}
          <div className={s.pad} data-away={shown || undefined} aria-hidden={shown || undefined}>
            <NumberPad onKey={onKey} okLabel="=" disabled={shown} />
          </div>
          {shown && (
            <div className={s.after}>
              <p className={`${s.working} num`}>
                {r.facts.map((f, i) => (
                  <Fragment key={f.label}>
                    {i > 0 && <span> {r.ops[i - 1]} </span>}
                    {f.value}
                  </Fragment>
                ))}
                <span> = </span>
                <b>{r.answer}</b>
              </p>
              <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
                {index + 1 < ROUNDS ? "Next sum" : "See results"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
