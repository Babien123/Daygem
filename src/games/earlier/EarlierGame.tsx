"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { ComboMeter } from "@/games/kit/Juice";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { formatYear } from "./data";
import { type Answer, createRounds, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import s from "./Earlier.module.css";

export function EarlierGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"ask" | "reveal">("ask");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;

  const pick = useCallback(
    (side: 0 | 1 | null) => {
      if (phase !== "ask") return;
      const a = scoreAnswer(r, side, performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.right));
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

  useLayoutEffect(() => {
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
    const id = window.setTimeout(next, answersRef.current[index]?.right ? 1800 : 2800);
    return () => window.clearTimeout(id);
  }, [phase, next, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "ask" && (e.key === "1" || e.key === "ArrowLeft")) pick(0);
      if (phase === "ask" && (e.key === "2" || e.key === "ArrowRight")) pick(1);
      if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pick, next]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const gapText = r.gap === 1 ? "1 year apart" : `${r.gap} years apart`;

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "ask" ? (
            "Which came first?"
          ) : a?.right ? (
            <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <span className={s.bad}><MissSound />{a?.picked === null ? "Time's up" : "Other way round"} · {gapText}</span>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <ComboMeter streak={streakOf(answers, (x) => x.right)} multiplier={comboMultiplier(streakOf(answers, (x) => x.right))} />
      <div className={s.pair} key={`p${index}`} data-testid="earlier-pair" data-first={r.first} data-phase={phase}>
        {r.pair.map((ev, k) => {
          const state = phase === "ask" ? "idle" : k === r.first ? "first" : "later";
          const picked = a?.picked === k;
          return (
            <button
              key={ev.text}
              type="button"
              className={s.card}
              data-state={state}
              data-picked={picked || undefined}
              data-wrong={(picked && !a?.right) || undefined}
              onClick={() => pick(k as 0 | 1)}
              disabled={phase !== "ask"}
              style={{ animationDelay: `${k * 90}ms` }}
            >
              <span className={s.text}>{ev.text}</span>
              <span className={s.year} data-shown={phase === "reveal" || undefined}>
                {phase === "reveal" ? formatYear(ev.year) : "????"}
              </span>
              {phase === "reveal" && <span className={s.tag}>{k === r.first ? "First" : "Later"}</span>}
            </button>
          );
        })}
        <span className={s.or} aria-hidden>
          {phase === "reveal" ? gapText : "or"}
        </span>
      </div>
      <div className={s.gapBar} role="img" aria-label={`Round ${index + 1}: events are closer together each round`}>
        {rounds.map((_, k) => (
          <span key={k} data-state={k < index ? "done" : k === index ? "now" : "todo"} />
        ))}
      </div>
      <p className={s.hint}>The pairs get closer in time every round. Keys 1 and 2 or the arrow keys work too.</p>
    </div>
  );
}
