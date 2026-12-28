"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import { Orbits } from "./Orbits";
import { Table, Tile } from "./Table";
import { KIND, kind } from "./periodic";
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
  const [bursts, burst] = useBursts();
  const r = rounds[index]!;
  const e = r.element;

  const pick = useCallback(
    (o: string | null) => {
      if (phase !== "ask") return;
      const a = scoreAnswer(r, o, performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.right));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
      if (a.right) burst({ x: 50, y: 34, tone: a.multiplier >= 1.3 ? "great" : "good", sparks: 16, spread: 150 });
    },
    [phase, r, burst],
  );
  // The round timer is set when the round starts; it must call the latest pick, not the one from that
  // render (whose phase is still the previous round's "reveal", so the timeout would silently do nothing).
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
      // Together, so the next element never shows with its answer already out.
      setPhase("ask");
      return setIndex(index + 1);
    }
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
      const n = Number(ev.key);
      if (phase === "ask" && n >= 1 && n <= 4) pick(r.options[n - 1]!);
      if (phase === "reveal" && ev.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pick, next, r]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const state = a ? (a.right ? "right" : "wrong") : "ask";
  const streak = streakOf(answers, (x) => x.right);
  const found = new Map(answers.flatMap((x, i) => (x.right ? [[rounds[i]!.element.number, rounds[i]!.element.symbol] as const] : [])));
  const family = KIND[kind(e.number)];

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
            <Miss>
              {a?.picked ? "Wrong" : "Time's up"} · {e.name} is {e.symbol}
            </Miss>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      <div className={k.duo}>
        <div className={`${k.stage} ${s.board}`} data-state={state}>
          <span className={s.glow} aria-hidden />
          <div className={s.atom}>
            <div className={s.tile} data-testid="elements-tile" data-answer={r.answer} data-ask={r.ask} data-correct={a ? a.right : undefined} data-tier={e.tier}>
              <div className={s.drop} key={index}>
                <Tile number={e.number} symbol={a || r.ask === "symbol" ? e.symbol : null} name={a || r.ask === "name" ? e.name : null} />
              </div>
              <span className="sr-only">
                Element {e.number}: {a || r.ask === "symbol" ? e.symbol : "symbol hidden"}, {a || r.ask === "name" ? e.name : "name hidden"}
              </span>
            </div>
            <Orbits className={s.orbits} number={e.number} state={state} />
          </div>
          <Table found={found} current={a ? e.number : null} right={a?.right} />
          {a && (
            <span className={s.note}>
              {!a.right && a.picked ? (
                r.ask === "name" ? (
                  `${a.picked} isn't ${e.name}.`
                ) : (
                  `${e.symbol} isn't ${a.picked}.`
                )
              ) : (
                <>
                  <svg viewBox="0 0 10 10" aria-hidden>
                    <circle cx="5" cy="5" r="4.5" fill={family.color} />
                  </svg>
                  {family.name}
                </>
              )}
            </span>
          )}
          <Bursts bursts={bursts} />
        </div>

        <div className={s.side}>
          <div className={s.options} key={`o${index}`} data-ask={r.ask}>
            {r.options.map((o, i) => {
              const st = phase === "ask" ? "idle" : o === r.answer ? "answer" : o === a?.picked ? "picked" : "dim";
              return (
                <button key={o} type="button" className={`${k.option} ${s.opt}`} data-state={st} onClick={() => pick(o)} disabled={phase !== "ask"} style={{ ["--i" as string]: i }}>
                  <span className={k.keycap}>{i + 1}</span>
                  {o}
                </button>
              );
            })}
          </div>
          <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
          <p className={`${k.hint} ${s.hint}`}>Many symbols come from Latin: gold is aurum, lead is plumbum.</p>
        </div>
      </div>
    </div>
  );
}
