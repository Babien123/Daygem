"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import type { GameViewProps } from "@/platform/types";
import { createTargets, ROUNDS, scoreStop, type Stop, verdict, VISIBLE_MS } from "./logic";
import s from "./Tick.module.css";

const fmt = (ms: number) => (ms / 1000).toFixed(2);

export function TickGame({ seed, onFinish }: GameViewProps) {
  const targets = useMemo(() => createTargets(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"ready" | "running" | "stopped">("ready");
  const [results, setResults] = useState<Stop[]>([]);
  const [hidden, setHidden] = useState(false);
  const clockRef = useRef<HTMLSpanElement>(null);
  const startedAt = useRef(0);
  const gameStart = useRef(0);
  const resultsRef = useRef<Stop[]>([]);
  const finished = useRef(false);
  const target = targets[index]!;

  useEffect(() => {
    if (phase !== "running") return;
    let raf = 0;
    const loop = (now: number) => {
      const el = Math.max(0, now - startedAt.current);
      if (clockRef.current) clockRef.current.textContent = el < VISIBLE_MS ? fmt(el) : "?.??";
      if (el >= VISIBLE_MS) setHidden(true);
      if (el > target + 6000) return stop(now);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const begin = (at: number) => {
    if (!gameStart.current) gameStart.current = performance.now();
    startedAt.current = at;
    setHidden(false);
    setPhase("running");
  };
  const stop = (at: number) => {
    const res = scoreStop(target, at - startedAt.current);
    resultsRef.current = [...resultsRef.current, res];
    setResults(resultsRef.current);
    setPhase("stopped");
  };
  const press = (at: number) => {
    if (phase === "ready") begin(at);
    else if (phase === "running") stop(at);
  };

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      setIndex(index + 1);
      setPhase("ready");
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === " ") {
        e.preventDefault();
        press(performance.now());
      }
      if (e.key === "Enter" && phase === "stopped") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase === "stopped" ? results[index] : undefined;
  // Where your stop landed on a ±1.2 s scale around the target.
  const offPct = res ? Math.max(-1, Math.min(1, res.err / 1200)) * 50 : 0;

  return (
    <div className={s.game}>
      <GameHud round={index + 1} rounds={ROUNDS} prompt={res ? <PointsLine points={res.points} parts={[verdict(res.err)]} multiplier={1} missText={verdict(res.err)} /> : "Stop exactly on time"} score={sumPoints(results)} timer={null} />
      <div className={s.target}>
        <span className="eyebrow">Target</span>
        <span className={`${s.targetNum} num`} data-testid="tick-target" data-ms={target}>
          {fmt(target)} s
        </span>
      </div>
      <button
        type="button"
        className={s.watch}
        data-phase={phase}
        data-testid="tick-watch"
        onPointerDown={(e) => {
          e.preventDefault();
          press(performance.now());
        }}
      >
        <span className={s.face} data-hidden={(phase === "running" && hidden) || undefined}>
          <span className={s.hand} data-running={phase === "running" || undefined} />
        </span>
        <span ref={clockRef} className={`${s.clock} num`} data-hidden={(phase === "running" && hidden) || undefined}>
          {res ? fmt(res.ms) : "0.00"}
        </span>
        <span className={s.label}>{phase === "ready" ? "Tap to start" : phase === "running" ? (hidden ? "Tap to stop" : "Feel the time…") : res!.err === 0 ? "Exactly!" : `${res!.err > 0 ? "+" : "−"}${fmt(Math.abs(res!.err))} s`}</span>
      </button>
      <div className={s.scale} aria-hidden>
        <span className={s.zero} />
        {res && <span className={s.marker} style={{ left: `${50 + offPct}%` }} data-good={Math.abs(res.err) <= 150 || undefined} />}
        <span className={s.early}>early</span>
        <span className={s.late}>late</span>
      </div>
      <div className={s.footer}>
        <span className={s.hint}>Tap (or Space) to start; the clock hides after one second.</span>
        {phase === "stopped" && (
          <button type="button" className={s.next} onClick={next} ref={focusNoScroll}>
            {index + 1 < ROUNDS ? "Next" : "See results"} →
          </button>
        )}
      </div>
    </div>
  );
}
