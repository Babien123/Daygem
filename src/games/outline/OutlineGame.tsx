"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { WORLD } from "@/games/pinpoint/logic";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import s from "./Outline.module.css";

type Phase = "ask" | "reveal";

export function OutlineGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ask");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;

  const pick = useCallback(
    (name: string | null) => {
      if (phase !== "ask") return;
      const a = scoreAnswer(r, name, performance.now() - askedAt.current, streakOf(answersRef.current, (x) => x.correct));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
    },
    [phase, r],
  );

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    askedAt.current = performance.now();
    setPhase("ask");
  }, [index]);

  useEffect(() => {
    if (phase !== "ask") return;
    const id = window.setTimeout(() => pick(null), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [phase, pick]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) setIndex(index + 1);
    else if (!finished.current) {
      finished.current = true;
      const all = answersRef.current;
      onFinish({
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }
  }, [index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = Number(e.key);
      if (phase === "ask" && k >= 1 && k <= 4) pick(r.options[k - 1]!.name);
      if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pick, next, r]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const [x0, y0, x1, y1] = r.country.box;
  const pad = Math.max(x1 - x0, y1 - y0) * 0.08;
  const located = WORLD.countries.find((c) => c.name === r.country.name);

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "ask" ? (
            "Which country is this?"
          ) : a?.correct ? (
            <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <span className={s.bad}><MissSound />{a?.picked ? "Wrong" : "Time's up"} · it's {r.country.name}</span>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      <div className={s.stage} data-phase={phase} data-correct={a ? a.correct : undefined}>
        <svg key={`sh${index}`} viewBox={`${x0 - pad} ${y0 - pad} ${x1 - x0 + pad * 2} ${y1 - y0 + pad * 2}`} className={s.shape} role="img" aria-label="Country silhouette">
          <path d={r.country.d} pathLength={1} vectorEffect="non-scaling-stroke" />
        </svg>
        {phase === "reveal" && located && (
          <div className={s.locator}>
            <svg viewBox={`0 0 ${WORLD.width} ${WORLD.height}`} aria-hidden>
              {WORLD.countries.map((c) => (
                <path key={c.name} d={c.d} data-hit={c.name === r.country.name || undefined} />
              ))}
            </svg>
            <span className={s.locName}>{r.country.name}</span>
          </div>
        )}
      </div>

      <div className={s.options} key={`o${index}`}>
        {r.options.map((o, k) => {
          const state = phase === "ask" ? "idle" : o.name === r.country.name ? "answer" : o.name === a?.picked ? "picked" : "dim";
          return (
            <button key={o.name} type="button" className={s.opt} data-state={state} onClick={() => pick(o.name)} disabled={phase !== "ask"} style={{ animationDelay: `${250 + k * 60}ms` }}>
              <span className={s.key}>{k + 1}</span>
              {o.name}
            </button>
          );
        })}
      </div>
      <div className={s.footer}>
        <span className={s.hint}>{phase === "ask" ? "Wrong options are countries of a similar size." : "Same shape, true borders. Natural Earth data."}</span>
        {phase === "reveal" && (
          <button type="button" className={s.next} onClick={next} autoFocus>
            {index + 1 < ROUNDS ? "Next" : "See results"} →
          </button>
        )}
      </div>
    </div>
  );
}
