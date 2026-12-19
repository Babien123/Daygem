"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createRounds, ROUNDS, scoreStop, type Stop, verdict } from "./logic";
import s from "./DeadOn.module.css";

type Phase = "ready" | "running" | "result";
const GIVE_UP_AFTER_MS = 3000;

const fmt = (ms: number) => (ms / 1000).toFixed(2);

export function DeadOnGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [elapsed, setElapsed] = useState(0);
  const [stops, setStops] = useState<Stop[]>([]);
  const stopsRef = useRef<Stop[]>([]);
  const startAt = useRef(0);
  const raf = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const phaseRef = useRef<Phase>("ready");
  const r = rounds[index]!;

  const setPh = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  useEffect(() => {
    if (!gameStart.current) gameStart.current = performance.now();
    setPh("ready");
    setElapsed(0);
  }, [index]);

  const stop = useCallback(() => {
    if (phaseRef.current !== "running") return;
    cancelAnimationFrame(raf.current);
    const t = performance.now() - startAt.current;
    setElapsed(t);
    const st = scoreStop(r.targetMs, t);
    stopsRef.current = [...stopsRef.current, st];
    setStops(stopsRef.current);
    setPh("result");
  }, [r]);

  const start = useCallback(() => {
    if (phaseRef.current !== "ready") return;
    startAt.current = performance.now();
    setPh("running");
    const tick = () => {
      const t = performance.now() - startAt.current;
      setElapsed(t);
      if (t > r.targetMs + GIVE_UP_AFTER_MS) return stop();
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, [r, stop]);

  const next = useCallback(() => {
    if (phaseRef.current !== "result") return;
    if (index + 1 < ROUNDS) setIndex(index + 1);
    else if (!finished.current) {
      finished.current = true;
      const all = stopsRef.current;
      onFinish({
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }
  }, [index, onFinish]);

  const act = useCallback(() => {
    if (phaseRef.current === "ready") start();
    else if (phaseRef.current === "running") stop();
  }, [start, stop]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.key !== "Enter") return;
      e.preventDefault();
      if (phaseRef.current === "result") next();
      else act();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [act, next]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const st = phase === "result" ? stops[index] : undefined;
  const hidden = phase === "running" && elapsed > r.visibleMs;
  const fade = phase === "running" ? Math.min(1, Math.max(0, (elapsed - r.visibleMs * 0.55) / (r.visibleMs * 0.45))) : 0;
  const tone = st ? (Math.abs(st.errorMs) <= 80 ? "good" : Math.abs(st.errorMs) <= 300 ? "ok" : "off") : undefined;
  const span = r.targetMs * 1.35;

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "ready" ? (
            <>
              Stop at exactly <b className="num">{fmt(r.targetMs)} s</b>
            </>
          ) : phase === "running" ? (
            hidden ? "Count in your head…" : "Clock running"
          ) : (
            <PointsLine points={st?.points ?? 0} parts={[`${st && st.errorMs > 0 ? "+" : ""}${fmt(st?.errorMs ?? 0)} s`]} multiplier={1} missText="+0 · over a second off" />
          )
        }
        score={sumPoints(stops)}
        timer={null}
      />

      <button
        type="button"
        className={s.stage}
        data-phase={phase}
        data-tone={tone}
        data-testid="deadon-stage"
        onPointerDown={(e) => {
          e.preventDefault();
          if (phaseRef.current === "result") return;
          act();
        }}
        aria-label={phase === "ready" ? "Start the clock" : phase === "running" ? "Stop the clock" : "Result"}
      >
        <svg className={s.ring} viewBox="0 0 200 200" aria-hidden>
          <circle cx="100" cy="100" r="88" className={s.track} />
          <circle
            cx="100"
            cy="100"
            r="88"
            className={s.sweep}
            pathLength={1}
            style={{ strokeDashoffset: 1 - Math.min(1, (phase === "ready" ? 0 : elapsed) / r.targetMs), opacity: phase === "running" ? 1 - fade : phase === "result" ? 1 : 0.25 }}
          />
        </svg>
        <span className={s.center}>
          {phase === "ready" && (
            <>
              <span className={s.target}>
                {fmt(r.targetMs)}
                <small>s</small>
              </span>
              <span className={s.cta}>Tap to start · tap again to stop</span>
            </>
          )}
          {phase === "running" && (
            <>
              <span className={`${s.clock} num`} style={{ opacity: 1 - fade, filter: `blur(${fade * 8}px)` }}>
                {fmt(elapsed)}
              </span>
              {hidden && (
                <span className={s.dots} aria-hidden>
                  <i />
                  <i />
                  <i />
                </span>
              )}
              <span className={s.cta}>Tap at {fmt(r.targetMs)} s</span>
            </>
          )}
          {phase === "result" && st && (
            <>
              <span className={`${s.clock} ${s.final} num`}>{fmt(elapsed)}</span>
              <span className={s.verdict}>{verdict(st.errorMs)}</span>
            </>
          )}
        </span>
      </button>

      {phase === "result" && st && (
        <div className={s.after}>
          <div className={s.line} aria-hidden>
            <span className={s.zone} style={{ left: `${((r.targetMs - 200) / span) * 100}%`, width: `${(400 / span) * 100}%` }} />
            <span className={s.mark} data-kind="target" style={{ left: `${(r.targetMs / span) * 100}%` }}>
              <b>{fmt(r.targetMs)}</b>
            </span>
            <span className={s.mark} data-kind="you" style={{ left: `${(Math.min(span, elapsed) / span) * 100}%` }}>
              <b>you</b>
            </span>
          </div>
          <button type="button" className={s.next} onClick={next} ref={focusNoScroll}>
            {index + 1 < ROUNDS ? "Next" : "See results"} →
          </button>
        </div>
      )}
    </div>
  );
}
