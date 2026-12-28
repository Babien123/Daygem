"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnswerMap } from "@/games/kit/AnswerMap";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import k from "@/games/kit/Stage.module.css";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { WORLD } from "@/games/pinpoint/logic";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import s from "./Outline.module.css";

type Phase = "ask" | "reveal";

export function OutlineGame({ seed, theme, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed, theme), [seed, theme]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ask");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;
  const [bursts, burst] = useBursts();

  const pick = useCallback(
    (name: string | null) => {
      if (phase !== "ask") return;
      const a = scoreAnswer(r, name, performance.now() - askedAt.current, streakOf(answersRef.current, (x) => x.correct));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
      if (a.correct) burst({ x: 50, y: 46, tone: a.multiplier >= 1.3 ? "great" : "good", sparks: 14, spread: 90 });
    },
    [phase, r, burst],
  );

  useLayoutEffect(() => {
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
      onFinish({ perfect: all.every((a) => a.correct),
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
            <Miss>
              {a?.picked ? "Wrong" : "Time's up"} · it's {r.country.name}
            </Miss>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      <div className={k.duo}>
        <div className={`${k.stage} ${s.stage}`} data-phase={phase} data-correct={a ? a.correct : undefined}>
          <svg key={`sh${index}`} viewBox={`${x0 - pad} ${y0 - pad} ${x1 - x0 + pad * 2} ${y1 - y0 + pad * 2}`} className={s.shape} role="img" aria-label="Country silhouette">
            <defs>
              <linearGradient id="outline-fill" x1="0" y1="0" x2="0.35" y2="1">
                <stop offset="0" stopColor="#ffc63c" />
                <stop offset="0.5" stopColor="#ff9a2a" />
                <stop offset="1" stopColor="#ee5a1e" />
              </linearGradient>
            </defs>
            <path d={r.country.d} pathLength={1} vectorEffect="non-scaling-stroke" />
          </svg>
          {phase === "reveal" && located && <AnswerMap answer={r.country.name} className={s.locator} testId="outline-answer-map" />}
          {phase === "reveal" && (
            <span className={s.nameTag} data-correct={a?.correct || undefined}>
              {r.country.name}
            </span>
          )}
          <Bursts bursts={bursts} />
        </div>

        <div>
          <div className={s.options} key={`o${index}`}>
            {r.options.map((o, n) => {
              const state = phase === "ask" ? "idle" : o.name === r.country.name ? "answer" : o.name === a?.picked ? "picked" : "dim";
              return (
                <button key={o.name} type="button" className={`${k.option} ${s.opt}`} data-state={state} onClick={() => pick(o.name)} disabled={phase !== "ask"} style={{ animationDelay: phase === "ask" ? `${250 + n * 60}ms` : undefined }}>
                  <span className={k.keycap}>{n + 1}</span>
                  {o.name}
                  {state === "answer" && <span className={k.mark} aria-hidden>✓</span>}
                  {state === "picked" && <span className={k.mark} aria-hidden>✕</span>}
                </button>
              );
            })}
          </div>
          <div className={s.footer}>
            {phase === "ask" ? (
              <span className={s.hint}>Wrong options are countries of a similar size.</span>
            ) : (
              <button type="button" className={`${k.next} ${s.next}`} onClick={next} ref={focusNoScroll}>
                {index + 1 < ROUNDS ? "Next" : "See results"} <span aria-hidden>→</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
