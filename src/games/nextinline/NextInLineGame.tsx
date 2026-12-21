"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createPuzzles, ROUNDS, scoreAnswer } from "./logic";
import s from "./NextInLine.module.css";

type Phase = "ask" | "reveal";
const REVEAL_MS = 1900;

export function NextInLineGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const puzzles = useMemo(() => createPuzzles(seed, difficulty), [seed, difficulty]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ask");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const p = puzzles[index]!;

  const pick = useCallback(
    (n: number | null) => {
      if (phase !== "ask") return;
      const streak = streakOf(answersRef.current, (a) => a.correct);
      const a = scoreAnswer(p, n, performance.now() - askedAt.current, streak);
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
    },
    [phase, p],
  );

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    askedAt.current = performance.now();
    setPhase("ask");
  }, [index]);

  useEffect(() => {
    if (phase === "ask") {
      const id = window.setTimeout(() => pick(null), p.timeMs);
      return () => window.clearTimeout(id);
    }
    const id = window.setTimeout(() => {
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
    }, REVEAL_MS);
    return () => window.clearTimeout(id);
  }, [phase, index, pick, onFinish, p.timeMs]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = Number(e.key);
      if (k >= 1 && k <= 4) pick(p.options[k - 1]!);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pick, p]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const streak = streakOf(answers, (x) => x.correct);

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "ask" ? (
            "What comes next?"
          ) : a?.correct ? (
            <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <span className={s.bad}><MissSound />{a?.picked == null ? "Time's up" : "Not that one"}</span>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `q${index}`, ms: p.timeMs } : null}
      />

      <div className={s.row} key={`r${index}`} data-phase={phase}>
        {p.terms.map((t, i) => (
          <span key={i} className={s.term} style={{ animationDelay: `${i * 70}ms` }}>
            {t.toLocaleString("en-US")}
          </span>
        ))}
        <span className={s.slot} data-state={phase === "ask" ? "open" : a?.correct ? "right" : "wrong"} style={{ animationDelay: `${p.terms.length * 70}ms` }}>
          {phase === "ask" ? "?" : p.answer.toLocaleString("en-US")}
        </span>
      </div>

      <div className={s.rule} data-show={phase === "reveal"} aria-live="polite">
        {phase === "reveal" ? `Rule: ${p.rule}` : " "}
      </div>

      <div className={s.options} key={`o${index}`}>
        {p.options.map((o, i) => {
          const state = phase === "ask" ? "idle" : o === p.answer ? "answer" : o === a?.picked ? "picked" : "dim";
          return (
            <button key={o} type="button" className={s.opt} data-state={state} onClick={() => pick(o)} disabled={phase !== "ask"} style={{ animationDelay: `${380 + i * 60}ms` }}>
              <span className={s.key}>{i + 1}</span>
              <span className="num">{o.toLocaleString("en-US")}</span>
            </button>
          );
        })}
      </div>
      <p className={s.hint}>{streak >= 2 ? `${streak} in a row · combo ×${Math.min(1.5, 1 + 0.1 * streak).toFixed(1)}` : "Faster answers score more. Keys 1–4 work too."}</p>
    </div>
  );
}
