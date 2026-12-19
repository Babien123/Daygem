"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { ComboMeter, Spark } from "@/games/kit/Juice";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import s from "./Elements.module.css";

export function ElementsGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"ask" | "reveal">("ask");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;
  const e = r.element;

  const pick = useCallback(
    (o: string | null) => {
      if (phase !== "ask") return;
      const a = scoreAnswer(r, o, performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.right));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
    },
    [phase, r],
  );
  // The round timer is set when the round starts; it must call the latest pick, not the one from that
  // render (whose phase is still the previous round's "reveal", so the timeout would silently do nothing).
  const pickRef = useRef(pick);
  pickRef.current = pick;

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    setPhase("ask");
    const id = window.setTimeout(() => pickRef.current(null), ROUND_MS);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) return setIndex(index + 1);
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({ perfect: all.every((a) => a.right), score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    if (phase !== "reveal") return;
    const id = window.setTimeout(next, answersRef.current[index]?.right ? 1300 : 2400);
    return () => window.clearTimeout(id);
  }, [phase, next, index]);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const k = Number(ev.key);
      if (phase === "ask" && k >= 1 && k <= 4) pick(r.options[k - 1]!);
      if (phase === "reveal" && ev.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pick, next, r]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const hideSymbol = r.ask === "name" && phase === "ask";
  const hideName = r.ask === "symbol" && phase === "ask";

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "ask" ? (
            r.ask === "name" ? "Which symbol?" : "Which element?"
          ) : a?.right ? (
            <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <span className={s.bad}>
              <MissSound />
              
              {a?.picked ? "Wrong" : "Time's up"} · {e.name} is {e.symbol}
            </span>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <ComboMeter streak={streakOf(answers, (x) => x.right)} multiplier={comboMultiplier(streakOf(answers, (x) => x.right))} />
      <div className={s.stage} key={`c${index}`}>
        <div className={s.tile} data-testid="elements-tile" data-answer={r.answer} data-ask={r.ask} data-correct={a ? a.right : undefined} data-tier={e.tier}>
          <span className={s.number}>{e.number}</span>
          <span className={s.symbol} data-hidden={hideSymbol || undefined}>
            {hideSymbol ? "?" : e.symbol}
          </span>
          <span className={s.name} data-hidden={hideName || undefined}>
            {hideName ? "? ? ?" : e.name}
          </span>
        </div>
        {phase === "reveal" && !a?.right && a?.picked && (
          <span className={s.note}>{r.ask === "name" ? `${a.picked} isn't ${e.name}.` : `${e.symbol} isn't ${a.picked}.`}</span>
        )}
      </div>
      <div className={s.options} key={`o${index}`} data-ask={r.ask}>
        {r.options.map((o, k) => {
          const state = phase === "ask" ? "idle" : o === r.answer ? "answer" : o === a?.picked ? "picked" : "dim";
          return (
            <button key={o} type="button" className={s.opt} data-state={state} onClick={() => pick(o)} disabled={phase !== "ask"} style={{ animationDelay: `${120 + k * 50}ms` }}>
              <span className={s.key}>{k + 1}</span>
              {o}
              {state === "answer" && a?.right && <Spark tone={a.multiplier >= 1.3 ? "great" : "good"} />}
            </button>
          );
        })}
      </div>
      <p className={s.hint}>Many symbols come from Latin: gold is aurum, lead is plumbum. Keys 1–4 work too.</p>
    </div>
  );
}
