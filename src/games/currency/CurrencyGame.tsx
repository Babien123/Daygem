"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { KnowledgeBurst } from "@/games/kit/knowledge-burst";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import s from "./Currency.module.css";

const REGION: Record<string, string> = { europe: "Europe", asia: "Asia", africa: "Africa", americas: "The Americas", oceania: "Oceania", mideast: "Middle East & North Africa" };

export function CurrencyGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"ask" | "reveal">("ask");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;

  const pick = useCallback(
    (name: string | null) => {
      if (phase !== "ask") return;
      const a = scoreAnswer(r, name, performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.right));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
    },
    [phase, r],
  );
  // The round timer must call the latest pick (see Capitals): a stale one would see the old phase.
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
      scrollGameIntoView(rootRef.current);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    if (phase !== "reveal") return;
    const id = window.setTimeout(next, answersRef.current[index]?.right ? 1400 : 2600);
    return () => window.clearTimeout(id);
  }, [phase, next, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = Number(e.key);
      if (phase === "ask" && k >= 1 && k <= 4) pick(r.options[k - 1]!);
      if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pick, next, r]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const e = r.entry;
  const trapped = a && !a.right && a.picked && a.picked === e.trap;
  let note = "";
  if (a) {
    if (r.reverse) note = a.right ? `Only ${e.country} uses the ${e.name.toLowerCase()}.` : `The ${e.name.toLowerCase()} is ${e.country}'s money.`;
    else if (a.right) note = `${e.full} · ${e.code}`;
    else if (trapped && e.family === "euro") note = `Tempting, but ${e.country} pays in euros.`;
    else if (trapped) note = `Not the ${a.picked!.toLowerCase()}. ${e.country} uses the ${e.full} · ${e.code}`;
    else note = e.family === "euro" ? `${e.country} pays in euros · EUR` : `${e.country} uses the ${e.full} · ${e.code}`;
  }

  return (
    <div className={s.game} ref={rootRef}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "ask" ? (
            r.reverse ? "Which country uses it?" : "What do they pay with?"
          ) : a?.right ? (
            <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <span className={s.bad}>
              <MissSound />
              {a?.picked ? "Wrong" : "Time's up"} · {r.answer}
            </span>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <div className={s.note} key={`n${index}`} data-correct={a ? a.right : undefined} data-reverse={r.reverse || undefined} data-testid="currency-card" data-answer={r.answer}>
        <span className={s.guilloche} aria-hidden />
        <span className={s.corner} data-pos="tl">{r.reverse ? "?" : a ? e.code : "???"}</span>
        <span className={s.corner} data-pos="br">{index + 1}</span>
        <span className={s.eyebrow}>{r.reverse ? "One country only" : REGION[e.region]}</span>
        <span className={s.title}>{r.reverse ? e.name : e.country}</span>
        <span className={s.tier} role="img" aria-label={`Difficulty ${r.tier} of 3`}>
          {[1, 2, 3].map((t) => (
            <span key={t} data-on={t <= r.tier} />
          ))}
        </span>
        {a && <span className={s.reveal}>{note}</span>}
        <span className={s.seal} aria-hidden>
          {r.reverse ? "⇄" : "¤"}
        </span>
      </div>
      <div className={s.options} key={`o${index}`}>
        {r.options.map((o, k) => {
          const state = phase === "ask" ? "idle" : o === r.answer ? "answer" : o === a?.picked ? "picked" : "dim";
          return (
            <button key={o} type="button" className={s.opt} data-state={state} onClick={() => pick(o)} disabled={phase !== "ask"} style={{ animationDelay: `${120 + k * 50}ms` }}>
              <span className={s.key}>{k + 1}</span>
              {o}
              {state === "answer" && a?.right && <KnowledgeBurst color="#4fbf8b" />}
            </button>
          );
        })}
      </div>
      <p className={s.hint}>{r.reverse ? "Flipped round: name the only country that uses this currency." : "Careful: not every EU country uses the euro, and some non-EU ones do."}</p>
    </div>
  );
}
