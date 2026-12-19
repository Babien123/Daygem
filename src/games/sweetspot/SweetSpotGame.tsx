"use client";

import { Spark } from "@/games/kit/Juice";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps } from "@/platform/types";
import { createRounds, needleAt, ROUNDS, scoreStop, type Stop, TIMEOUT_MS } from "./logic";
import s from "./SweetSpot.module.css";

export function SweetSpotGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"run" | "stopped">("run");
  const [results, setResults] = useState<Stop[]>([]);
  const needleRef = useRef<HTMLDivElement>(null);
  const startAt = useRef(0);
  const gameStart = useRef(0);
  const posRef = useRef(0);
  const resultsRef = useRef<Stop[]>([]);
  const finished = useRef(false);
  const r = rounds[index]!;

  useEffect(() => {
    if (phase !== "run") return;
    if (!gameStart.current) gameStart.current = performance.now();
    startAt.current = performance.now();
    let raf = 0;
    const loop = (now: number) => {
      const el = Math.max(0, now - startAt.current);
      if (el >= TIMEOUT_MS) return void stop(null);
      posRef.current = needleAt(el, r.speed);
      if (needleRef.current) {
        needleRef.current.style.left = `${posRef.current}%`;
        needleRef.current.dataset.pos = posRef.current.toFixed(2);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, index]);

  const stop = useCallback(
    (pos: number | null) => {
      if (phase !== "run") return;
      const streak = streakOf(resultsRef.current, (x) => x.hit);
      const res = scoreStop(r, pos, streak);
      resultsRef.current = [...resultsRef.current, res];
      setResults(resultsRef.current);
      setPhase("stopped");
    },
    [phase, r],
  );

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      setIndex(index + 1);
      setPhase("run");
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ perfect: all.every((a) => a.hit), score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  // Auto-advance after a short look at the result.
  useEffect(() => {
    if (phase !== "stopped") return;
    const id = window.setTimeout(next, 1100);
    return () => window.clearTimeout(id);
  }, [phase, next]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (phase === "run") stop(posRef.current);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase === "stopped" ? results[index] : undefined;
  const prompt = res ? (
    res.perfect ? (
      <span className={s.perfect}>Perfect! +{res.points}</span>
    ) : (
      <PointsLine points={res.points} parts={[`${res.base} accuracy`]} multiplier={res.mult} missText={res.pos === null ? "Too slow" : "Missed the zone"} />
    )
  ) : (
    "Stop it in the green"
  );

  return (
    <div className={s.game}>
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={sumPoints(results)} timer={phase === "run" ? { key: `t${index}`, ms: TIMEOUT_MS } : null} />
      <button
        type="button"
        className={s.field}
        data-testid="sweetspot-field"
        data-phase={phase}
        data-result={res ? (res.perfect ? "perfect" : res.hit ? "hit" : "miss") : undefined}
        data-center={r.center.toFixed(2)}
        onPointerDown={(e) => {
          e.preventDefault();
          if (phase === "run") stop(posRef.current);
        }}
        aria-label="Tap to stop the needle"
      >
            {res?.hit && <Spark tone={res.perfect ? "great" : "good"} sparks={res.perfect ? 16 : 10} spread={90} />}
        <div className={s.track} key={index}>
          <div className={s.zone} style={{ left: `${r.center - r.width / 2}%`, width: `${r.width}%` }}>
            <span className={s.center} />
          </div>
          {res?.pos !== undefined && res.pos !== null && <span className={s.mark} style={{ left: `${res.pos}%` }} />}
          <div ref={needleRef} className={s.needle} data-testid="sweetspot-needle" style={{ left: res?.pos != null ? `${res.pos}%` : "0%" }} />
        </div>
        <div className={s.pips} aria-hidden>
          {Array.from({ length: ROUNDS }, (_, i) => {
            const x = results[i];
            return <span key={i} data-state={x ? (x.perfect ? "perfect" : x.hit ? "hit" : "miss") : i === index ? "now" : undefined} />;
          })}
        </div>
        <span className={s.tapHint}>{phase === "run" ? "Tap anywhere here (or Space)" : res?.perfect ? "Dead centre" : res?.hit ? `${res.off!.toFixed(1)}% from centre` : ""}</span>
      </button>
    </div>
  );
}
