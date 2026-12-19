"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps } from "@/platform/types";
import { type Answer, createPairs, ROUND_MS, ROUNDS, scoreAnswer, valueText } from "./logic";
import s from "./WeighIn.module.css";

export function WeighInGame({ seed, onFinish }: GameViewProps) {
  const pairs = useMemo(() => createPairs(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<0 | 1 | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [results, setResults] = useState<Answer[]>([]);
  const resultsRef = useRef<Answer[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const p = pairs[index]!;
  const answered = picked !== null || timedOut;

  const record = useCallback((right: boolean) => {
    const a = scoreAnswer(right, performance.now() - askedAt.current, streakOf(resultsRef.current, (x) => x.right));
    resultsRef.current = [...resultsRef.current, a];
    setResults(resultsRef.current);
  }, []);

  useEffect(() => {
    if (!gameStart.current) gameStart.current = performance.now();
    askedAt.current = performance.now();
    setPicked(null);
    setTimedOut(false);
    const id = window.setTimeout(() => {
      setTimedOut(true);
      record(false);
    }, ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index, record]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) return setIndex(index + 1);
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ perfect: all.every((a) => a.right), score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    if (!answered) return;
    const id = window.setTimeout(next, picked === p.bigger ? 750 : 1500);
    return () => window.clearTimeout(id);
  }, [answered, next, picked, p.bigger]);

  const pick = (side: 0 | 1) => {
    if (answered) return;
    setPicked(side);
    record(side === p.bigger);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") pick(0);
      if (e.key === "ArrowRight") pick(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = answered ? results[index] : undefined;
  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={res ? <PointsLine points={res.points} parts={["100 right", `${res.speed} speed`]} multiplier={res.mult} missText={timedOut ? "Too slow" : "The other one"} /> : "Which is bigger?"}
        score={sumPoints(results)}
        timer={!answered ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <div className={s.scale} data-tilt={answered ? (p.bigger === 0 ? "left" : "right") : undefined} aria-hidden>
        <span className={s.beam} />
        <span className={s.pivot} />
      </div>
      <div className={s.sides} key={index} data-testid="weighin-pair" data-bigger={p.bigger}>
        {[p.left, p.right].map((side, k) => (
          <button
            key={k}
            type="button"
            className={s.side}
            data-state={answered ? (k === p.bigger ? "bigger" : picked === k ? "wrong" : "smaller") : undefined}
            onClick={() => pick(k as 0 | 1)}
            disabled={answered}
          >
            <span className={s.label}>{side.label}</span>
            {answered && <span className={s.value}>= {valueText(side)}</span>}
          </button>
        ))}
      </div>
      <p className={s.hint}>Tap the bigger side (or ← / →). No ties, ever.</p>
    </div>
  );
}
