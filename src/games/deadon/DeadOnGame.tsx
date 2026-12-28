"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Ball, Shades } from "@/games/kit/estimation-art";
import { Aside } from "@/games/kit/estimation-kit";
import type { Tier } from "@/games/kit/estimationScore";
import ui from "@/games/kit/EstimationUi.module.css";
import { GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createRounds, ROUNDS, scoreStop, type Stop, verdict } from "./logic";
import { Reef } from "./Reef";
import s from "./DeadOn.module.css";

type Phase = "ready" | "running" | "result";
const GIVE_UP_AFTER_MS = 3000;
/** The ring: its radius and how thick it is, in a drawing 220 wide. A full turn is the time you are to stop at. */
const R = 88;
const THICK = 15;

const fmt = (ms: number) => (ms / 1000).toFixed(2);
const signed = (err: number) => (Math.abs(err) < 5 ? "0.00" : `${err > 0 ? "+" : "−"}${fmt(Math.abs(err))}`);

/** The frame and the tile: gold within 0.02 s, green to 0.2, amber to 0.45, then red. As in the words of verdict(). */
const tierOf = (err: number): Tier => {
  const a = Math.abs(err);
  return a <= 20 ? "perfect" : a <= 200 ? "great" : a <= 450 ? "off" : "miss";
};

/** Part of the ring, from the top and round to `turn` (0..1), or from one point to another. */
function Arc({ from = 0, to, className, width = THICK }: { from?: number; to: number; className?: string; width?: number }) {
  return <circle cx="110" cy="110" r={R} fill="none" pathLength={1} strokeWidth={width} strokeDasharray={`0 ${from} ${Math.max(0, to - from)} 2`} className={className} transform="rotate(-90 110 110)" />;
}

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
  const id = useId().replace(/:/g, "");
  const r = rounds[index]!;

  const setPh = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  useLayoutEffect(() => {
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
  const tier = st && tierOf(st.errorMs);
  // How much of the ring is filled: all of it when you stop dead on. Past that a second lap begins on top.
  const turn = phase === "ready" ? 0 : elapsed / r.targetMs;
  const full = Math.min(1, turn);
  const over = st && turn > 1 ? Math.min(1, turn - 1) : 0;
  const head = ((over || full) * 360 - 90) * (Math.PI / 180);

  return (
    <div className={ui.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "ready" ? (
            <>
              Stop at exactly <b className={`${ui.target} num`}>{fmt(r.targetMs)} s</b>
            </>
          ) : phase === "running" ? (
            hidden ? "Count in your head…" : "Clock running"
          ) : (
            <PointsLine points={st?.points ?? 0} parts={[`${signed(st?.errorMs ?? 0)} s`]} multiplier={1} missText="+0 · over a second off" />
          )
        }
        score={sumPoints(stops)}
      />

      <div className={ui.split}>
        <button
          type="button"
          className={`${k.stage} ${ui.board} ${s.stage}`}
          data-phase={phase}
          data-tier={tier}
          data-testid="deadon-stage"
          onPointerDown={(e) => {
            e.preventDefault();
            if (phaseRef.current === "result") return;
            act();
          }}
          aria-label={phase === "ready" ? "Start the clock" : phase === "running" ? "Stop the clock" : "Result"}
        >
          <Reef />
          {tier === "perfect" && <span className={ui.flash} />}
          <span className={s.dial}>
            <svg className={s.ring} viewBox="0 0 220 220" aria-hidden>
              <Shades id={id} hues={["ivory", "gold", "ruby", "green"]} />
              <defs>
                <radialGradient id={`${id}-lens`} cx="0.42" cy="0.32" r="0.75" className={s.lens}>
                  <stop offset="0" />
                  <stop offset="1" />
                </radialGradient>
              </defs>
              {phase === "ready" && <circle cx="110" cy="110" r={R + 2} className={s.pulse} />}
              <circle cx="110" cy="114" r={R + THICK / 2 + 2} className={s.shadow} />
              <circle cx="110" cy="110" r={R + THICK / 2 + 2} className={s.rim} />
              <circle cx="110" cy="110" r={R} className={s.groove} strokeWidth={THICK} />
              <circle cx="110" cy="110" r={R} className={s.lights} pathLength={48} transform="rotate(-90 110 110)" />
              <circle cx="110" cy="110" r={R - THICK / 2 - 2} fill={`url(#${id}-lens)`} />
              {Array.from({ length: 24 }, (_, i) => (
                <rect key={i} x="109" y={38} width="2" height={i % 6 ? 4 : 8} rx="1" className={s.notch} transform={`rotate(${i * 15} 110 110)`} />
              ))}
              {phase !== "ready" && (
                <g className={s.sweep} style={{ opacity: phase === "running" ? 1 - fade : 1 }}>
                  {st && turn < 0.985 && <Arc from={full} to={0.995} className={s.missing} width={5} />}
                  <g data-tier={tier}>
                    <Arc to={full} className={s.edge} />
                    <Arc to={full} className={s.gold} width={THICK - 3} />
                    <Arc to={full} className={s.shine} width={3} />
                  </g>
                  {over > 0.004 && (
                    <g data-tier={tier}>
                      <Arc to={over} className={s.extra} width={THICK + 3} />
                    </g>
                  )}
                  <g transform={`translate(${110 + Math.cos(head) * R} ${110 + Math.sin(head) * R})`}>
                    <circle r={THICK / 2 + 4.4} fill="#fff" />
                    <Ball id={id} hue={!tier || tier === "perfect" || tier === "off" ? "gold" : tier === "miss" ? "ruby" : "green"} r={THICK / 2 + 2.4} />
                  </g>
                </g>
              )}
              {/* The mark to reach, at the top. */}
              <path d="M101 0.5 H119 L110 13 Z" className={s.mark} />
            </svg>
            <span className={s.center}>
              {phase === "ready" && (
                <span className={`${s.clock} ${s.target} num`} data-long={r.targetMs >= 9995 || undefined}>
                  {fmt(r.targetMs)}
                  <small>seconds</small>
                </span>
              )}
              {phase === "running" && (
                <>
                  <span className={`${s.clock} num`} style={{ opacity: 1 - fade, transform: `scale(${1 - fade * 0.25})` }}>
                    {fmt(elapsed)}
                  </span>
                  {hidden && (
                    <span className={s.dots} aria-hidden>
                      <i />
                      <i />
                      <i />
                    </span>
                  )}
                </>
              )}
              {st && (
                <span className={`${s.clock} ${s.final} num`} data-long={elapsed >= 9995 || undefined}>
                  {fmt(elapsed)}
                  <small>you stopped</small>
                </span>
              )}
            </span>
          </span>
          {tier === "perfect" && <Spark tone="great" sparks={26} spread={210} />}
          {!st && (
            <span className={`${ui.note} ${s.call}`} data-calm={(phase === "running" && !hidden) || undefined}>
              {phase === "ready" ? "Tap to start, tap again to stop" : `Tap at ${fmt(r.targetMs)} s`}
            </span>
          )}
        </button>
        <Aside
          goal={
            <>
              Stop at
              <b className="num">{fmt(r.targetMs)}</b>
              seconds
            </>
          }
          hint={
            <>
              The clock fades out. Keep counting in your head.<span className={s.keys}> Or use the space bar.</span>
            </>
          }
          result={st && tier ? { tier, label: verdict(st.errorMs), detail: Math.abs(st.errorMs) < 5 ? "to the hundredth" : `${fmt(Math.abs(st.errorMs))} s ${st.errorMs < 0 ? "early" : "late"}` } : null}
          next={st ? { text: index + 1 < ROUNDS ? "Next" : "See results", onClick: next } : null}
        />
      </div>
    </div>
  );
}
