"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnswerMap } from "@/games/kit/AnswerMap";
import { GameHud } from "@/games/kit/GameHud";
import { CITIES } from "@/games/pinpoint/logic";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import { Capitol } from "./Capitol";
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
  const [bursts, burst] = useBursts();
  const r = rounds[index]!;

  const pick = useCallback(
    (name: string | null) => {
      if (phase !== "ask") return;
      const a = scoreAnswer(r, name, performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.right));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
      // Fireworks over the capitol.
      if (a.right) [[50, 44], [20, 34], [80, 26]].forEach(([x, y], i) => window.setTimeout(() => burst({ x: x!, y: y!, tone: i ? "accent" : "great", sparks: 16, spread: i ? 64 : 110 }), 60 + i * 170));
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
      // Together, so the next country never shows with its answer already out.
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
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (phase === "ask" && n >= 1 && n <= 4) pick(r.options[n - 1]!);
      if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pick, next, r]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const trapped = a && !a.right && a.picked === r.country.trap;
  const streak = streakOf(answers, (x) => x.right);
  const state = a ? (a.right ? "right" : "wrong") : "ask";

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
            <Miss>
              {a?.picked ? "Wrong" : "Time's up"} · it&apos;s {r.country.capital}
            </Miss>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      <div className={k.duo}>
        <div className={`${k.stage} ${s.board}`} data-state={state} data-correct={a ? a.right : undefined} data-testid="capitals-card" data-answer={r.country.capital}>
          <span className={s.glow} aria-hidden />
          <Capitol state={state} />
          <div className={s.head} key={`c${index}`}>
            <span className={s.region}>
              {REGION[r.country.region]}
              <span className={s.tier} role="img" aria-label={`Difficulty ${r.country.tier} of 3`}>
                {[1, 2, 3].map((t) => (
                  <svg key={t} viewBox="-10 -10 20 20" data-on={t <= r.country.tier || undefined} aria-hidden>
                    <path d="M0-9L2.6-3.4L8.6-2.8L4.1 1.400L5.4 7.400L0 4.300L-5.4 7.400L-4.1 1.400L-8.6-2.800L-2.6-3.400Z" />
                  </svg>
                ))}
              </span>
            </span>
            <b style={{ ["--len" as string]: Math.max(...r.country.name.split(" ").map((w) => w.length), Math.ceil(r.country.name.length / 2)) }}>{r.country.name}</b>
          </div>
          {phase === "reveal" && a && !a.right && (
            <AnswerMap
              answer={MAP_NAME[r.country.name] ?? r.country.name}
              pin={capitalPin(r.country.name, r.country.capital)}
              className={s.map}
              testId="capitals-answer-map"
              caption={trapped ? `${a.picked} is famous, but not the capital` : undefined}
            />
          )}
          {/* The plate at the foot of the steps: it turns when the answer is out. */}
          <span key={`p${index}${phase}`} className={`${k.tile} ${s.plate}`} data-tone={a ? (a.right ? "good" : "near") : undefined}>
            {a ? r.country.capital : "?"}
          </span>
          <Bursts bursts={bursts} />
        </div>

        <div className={s.side}>
          <div className={s.options} key={`o${index}`}>
            {r.options.map((o, i) => {
              const st = phase === "ask" ? "idle" : o === r.country.capital ? "answer" : o === a?.picked ? "picked" : "dim";
              return (
                <button key={o} type="button" className={`${k.option} ${s.opt}`} data-state={st} onClick={() => pick(o)} disabled={phase !== "ask"} style={{ ["--i" as string]: i }}>
                  <span className={k.keycap}>{i + 1}</span>
                  {o}
                </button>
              );
            })}
          </div>
          <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
          <p className={`${k.hint} ${s.hint}`}>Watch out for famous cities that aren&apos;t capitals.</p>
        </div>
      </div>
    </div>
  );
}
