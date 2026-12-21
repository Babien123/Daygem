"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnswerMap } from "@/games/kit/AnswerMap";
import { GameHud } from "@/games/kit/GameHud";
import { CITIES } from "@/games/pinpoint/logic";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { ComboMeter, Spark } from "@/games/kit/Juice";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import s from "./Capitals.module.css";

/** Where Capitals' country names differ from the map's. */
const MAP_NAME: Record<string, string> = { "North Macedonia": "Macedonia", "Bosnia and Herzegovina": "Bosnia and Herz.", "Dominican Republic": "Dominican Rep." };
/** The capital as a map pin, when the Pinpoint city list has it. */
const capitalPin = (country: string, capital: string): [number, number] | undefined => {
  const c = CITIES.find((x) => x.name === capital && x.country === country);
  return c ? [c.lon, c.lat] : undefined;
};

const REGION: Record<string, string> = { europe: "Europe", asia: "Asia", africa: "Africa", americas: "The Americas", oceania: "Oceania", mideast: "Middle East" };

export function CapitalsGame({ seed, theme, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed, theme), [seed, theme]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"ask" | "reveal">("ask");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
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
    const onKey = (e: KeyboardEvent) => {
      const k = Number(e.key);
      if (phase === "ask" && k >= 1 && k <= 4) pick(r.options[k - 1]!);
      if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pick, next, r]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const trapped = a && !a.right && a.picked === r.country.trap;

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "ask" ? (
            "What's the capital?"
          ) : a?.right ? (
            <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <span className={s.bad}><MissSound />{a?.picked ? "Wrong" : "Time's up"} · it's {r.country.capital}</span>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <ComboMeter streak={streakOf(answers, (x) => x.right)} multiplier={comboMultiplier(streakOf(answers, (x) => x.right))} />
      <div className={s.card} key={`c${index}`} data-correct={a ? a.right : undefined} data-testid="capitals-card" data-answer={r.country.capital}>
        <span className={s.region}>{REGION[r.country.region]}</span>
        <span className={s.country}>{r.country.name}</span>
        <span className={s.tier} role="img" aria-label={`Difficulty ${r.country.tier} of 3`}>
          {[1, 2, 3].map((t) => (
            <span key={t} data-on={t <= r.country.tier} />
          ))}
        </span>
        {phase === "reveal" && a && !a.right && (
          <AnswerMap answer={MAP_NAME[r.country.name] ?? r.country.name} pin={capitalPin(r.country.name, r.country.capital)} className={s.answerMap} testId="capitals-answer-map" />
        )}
        {phase === "reveal" && (
          <span className={s.note}>
            {a?.right ? `${r.country.capital} it is.` : trapped ? `${a!.picked} is famous, but the capital is ${r.country.capital}.` : `The capital of ${r.country.name} is ${r.country.capital}.`}
          </span>
        )}
      </div>
      <div className={s.options} key={`o${index}`}>
        {r.options.map((o, k) => {
          const state = phase === "ask" ? "idle" : o === r.country.capital ? "answer" : o === a?.picked ? "picked" : "dim";
          return (
            <button key={o} type="button" className={s.opt} data-state={state} onClick={() => pick(o)} disabled={phase !== "ask"} style={{ animationDelay: `${120 + k * 50}ms` }}>
              <span className={s.key}>{k + 1}</span>
              {o}
              {state === "answer" && a?.right && <Spark tone={a.multiplier >= 1.3 ? "great" : "good"} />}
            </button>
          );
        })}
      </div>
      <p className={s.hint}>Watch out for famous cities that aren&apos;t capitals. Keys 1–4 work too.</p>
    </div>
  );
}
