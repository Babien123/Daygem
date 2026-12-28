"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, panWeight, ROUNDS, scoreAnswer } from "./logic";
import { RIGHT_BOWL, Scale, SCALE_BOX, ScaleDefs, ShapeGlyph } from "./Scale";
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

  useLayoutEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    roundStart.current = performance.now();
    phaseRef.current = "think";
    // After a result the page may sit scrolled down; start each puzzle from the top.
    if (index > 0) scrollGameIntoView(rootRef.current);
    const id = window.setTimeout(() => choose(null), round.timeMs);
    return () => window.clearTimeout(id);
  }, [index, round, choose]);

  // The beam starts to move when the first circles have landed.
  useEffect(() => {
    if (phase !== "reveal") {
      setSettled(false);
      return;
    }
    const id = window.setTimeout(() => setSettled(true), 240);
    return () => window.clearTimeout(id);
  }, [phase]);

  const next = useCallback(() => {
    if (phaseRef.current !== "reveal") return;
    if (index + 1 < ROUNDS) {
      // Together, or the next puzzle is on screen for a moment with its answer showing.
      setPhase("think");
      setIndex(index + 1);
    } else if (!finished.current) {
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

  // On reveal the right bowl holds the circles you picked; the beam tips if they don't balance.
  const shown = last?.pick ?? null;
  const leftW = panWeight(round.question, round.weights);
  const tilt = last && settled && !last.correct ? Math.max(-12, Math.min(12, ((shown ?? 0) - leftW) * 3)) : 0;
  const verdict = !last ? "" : last.correct ? "Balanced!" : last.pick === null ? "Out of time" : last.pick < round.answer ? "Too light" : "Too heavy";
  const ratio = SCALE_BOX.w / SCALE_BOX.h;

  return (
    <div className={s.game} ref={rootRef}>
      <ScaleDefs />
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          last ? (
            <PointsLine
              points={last.points}
              parts={[`${last.base}`, `${last.bonus} speed`]}
              multiplier={last.multiplier}
              missText={last.pick === null ? "+0 · no answer" : "+0 · combo lost"}
            />
          ) : (
            "Balance the last scale"
          )
        }
        score={score}
        timer={phase === "think" ? { key: `t${index}`, ms: round.timeMs } : null}
      />

      <div className={`${k.duo} ${s.duo}`} data-count={round.clues.length}>
        <div className={s.clues} key={`c${index}`} data-count={round.clues.length}>
          {round.clues.map((c, i) => (
            <figure key={i} className={s.clue} style={{ animationDelay: `${i * 110}ms` }}>
              <Scale left={c.left} right={c.right} swing="in" lamp="good" label={`Balanced scale ${i + 1}`} />
            </figure>
          ))}
        </div>

        <div className={s.main}>
          <div className={`${k.stage} ${s.question}`} data-phase={phase} data-correct={last?.correct}>
            {last ? (
              <div className={s.facts}>
                <span className={s.fact} data-tone="good">
                  <span>Needed</span>
                  <b className="num">{round.answer}</b>
                </span>
                <span className={s.verdict} data-good={last.correct || undefined}>{verdict}</span>
                <span className={s.fact} data-tone={last.correct ? "good" : "bad"}>
                  <span>You said</span>
                  <b className="num">{last.pick ?? "–"}</b>
                </span>
              </div>
            ) : (
              <p className={s.ask}>How many circles balance this?</p>
            )}
            <div className={s.hold}>
              <div className={s.rig} style={{ ["--ratio" as string]: ratio }} key={index}>
                <Scale
                  left={round.question}
                  right={shown !== null ? { circle: shown } : null}
                  tilt={tilt}
                  lamp={last && settled ? (last.correct ? "good" : "bad") : undefined}
                  swing={last?.correct && settled ? "level" : phase === "think" ? "in" : undefined}
                  tags={last ? [round.answer, last.pick ?? undefined] : undefined}
                  drop
                  label="Question scale"
                />
                {phase === "think" && <span className={s.wanted} style={RIGHT_BOWL} aria-hidden>?</span>}
                {last?.correct && settled && <Spark tone="good" sparks={16} spread={110} />}
              </div>
            </div>
          </div>

          <div className={s.choices} role="group" aria-label="Answers">
            {round.choices.map((c, i) => (
              <button
                key={`${index}-${c}`}
                type="button"
                className={`${k.option} ${s.choice}`}
                onClick={() => choose(c)}
                disabled={phase !== "think"}
                aria-label={`${c} circles`}
                data-state={!last ? undefined : c === round.answer ? "answer" : c === last.pick ? "picked" : "dim"}
              >
                <span className="num">{c}</span>
                <ShapeGlyph shape="circle" className={s.choiceGlyph} />
                <span className={`${k.keycap} ${s.choiceKey}`} aria-hidden>
                  {i + 1}
                </span>
              </button>
            ))}
          </div>

          <div className={s.foot}>
            {last ? (
              <button type="button" className={`${k.next} ${s.next}`} onClick={next} ref={focusNoScroll}>
                {index + 1 === ROUNDS ? "See results" : "Next"} <span aria-hidden>→</span>
              </button>
            ) : streak >= 2 ? (
              <span className={k.chip}>
                Combo <b>× {comboMultiplier(streak).toFixed(1)}</b>
              </span>
            ) : (
              <p className={k.hint}>
                {round.clues.length > 1 ? "The other scales are" : "The other scale is"} perfectly balanced.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
