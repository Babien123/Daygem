"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { FloatText, Sparks } from "@/games/kit/ReactionFx";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps } from "@/platform/types";
import { createRounds, needleAt, ROUNDS, scoreStop, type Stop, TIMEOUT_MS } from "./logic";
import s from "./SweetSpot.module.css";

/** The dial: the bar of the rules bent into 240 degrees, 0 at its lower left and 100 at its lower right. Drawn in 300 x 300. */
const turnOf = (pos: number) => -120 + pos * 2.4;
const pt = (deg: number, radius: number) => {
  const at = ((deg - 90) * Math.PI) / 180;
  return `${(150 + Math.cos(at) * radius).toFixed(2)},${(150 + Math.sin(at) * radius).toFixed(2)}`;
};
const arc = (from: number, to: number, radius: number) => `M${pt(from, radius)} A${radius},${radius} 0 ${to - from > 180 ? 1 : 0} 1 ${pt(to, radius)}`;
const BAND = 113;
const TICKS = Array.from({ length: 41 }, (_, i) => ({ turn: -120 + i * 6, long: i % 5 === 0 }));
const STAR = Array.from({ length: 20 }, (_, i) => {
  const at = ((i * 18 + 5) * Math.PI) / 180;
  const reach = i % 2 ? 2.2 : 7 + (i % 3) * 2.4;
  return `${(Math.cos(at) * reach).toFixed(1)},${(Math.sin(at) * reach).toFixed(1)}`;
}).join(" ");

export function SweetSpotGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"run" | "stopped">("run");
  const [results, setResults] = useState<Stop[]>([]);
  const needleRef = useRef<HTMLDivElement>(null);
  const startAt = useRef(0);
  const gameStart = useRef(0);
  const posRef = useRef(0);
  const trailRef = useRef<HTMLSpanElement>(null);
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
        const turn = `rotate(${turnOf(posRef.current).toFixed(2)}deg)`;
        needleRef.current.style.transform = turn;
        needleRef.current.dataset.pos = posRef.current.toFixed(2);
        // The light trails behind it, so it changes sides when the needle turns back.
        const back = Math.floor((el / 1000) * r.speed) % 2 === 1;
        if (trailRef.current) trailRef.current.style.transform = back ? `${turn} scaleX(-1)` : turn;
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
  const from = turnOf(r.center - r.width / 2);
  const to = turnOf(r.center + r.width / 2);
  const stoppedAt = res && res.pos !== null ? turnOf(res.pos) : -120;
  const [tipX, tipY] = pt(stoppedAt, BAND).split(",").map((v) => Number(v) / 3) as [number, number];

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
        <span className={s.rays} aria-hidden />
        <span className={s.dial}>
          <span className={s.glow} aria-hidden />
          <svg viewBox="0 0 300 300" className={s.face} aria-hidden>
            <defs>
              <linearGradient id="sweetspot-rim" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#ffe3dc" />
                <stop offset="0.36" stopColor="#ff8f92" />
                <stop offset="1" stopColor="#c21c4a" />
              </linearGradient>
              <radialGradient id="sweetspot-face" cx="50%" cy="34%" r="74%">
                <stop offset="0" stopColor="#d92a5a" />
                <stop offset="0.62" stopColor="#a5143f" />
                <stop offset="1" stopColor="#840d32" />
              </radialGradient>
              <linearGradient id="sweetspot-band" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#ff8b9c" />
                <stop offset="1" stopColor="#ef3a62" />
              </linearGradient>
              <linearGradient id="sweetspot-zone" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#8dffc8" />
                <stop offset="1" stopColor="#14c47c" />
              </linearGradient>
              <linearGradient id="sweetspot-needle" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#fff" />
                <stop offset="0.5" stopColor="#fff" />
                <stop offset="0.5" stopColor="#ffdf9a" />
                <stop offset="1" stopColor="#ffcf6a" />
              </linearGradient>
              <radialGradient id="sweetspot-hub" cx="35%" cy="28%" r="80%">
                <stop offset="0" stopColor="#fff8d6" />
                <stop offset="0.45" stopColor="#ffc53a" />
                <stop offset="1" stopColor="#d3690a" />
              </radialGradient>
            </defs>
            <circle cx="150" cy="150" r="149" fill="url(#sweetspot-rim)" />
            <circle cx="150" cy="150" r="139" className={s.groove} />
            <circle cx="150" cy="150" r="136" fill="url(#sweetspot-face)" />
            <path d={arc(-62, 28, 144)} className={s.shine} />
            <path d={arc(-120, 120, BAND)} className={s.track} />
            <path d={arc(-120, 120, BAND)} className={s.band} />
            {TICKS.map(({ turn, long }) => (
              <path key={turn} d={`M${pt(turn, 91)} L${pt(turn, long ? 81 : 86)}`} className={s.tick} data-long={long || undefined} />
            ))}
            <g key={index} className={s.zone}>
              <path d={arc(from, to, BAND)} className={s.zoneGlow} />
              <path d={arc(from, to, BAND)} className={s.zoneEdge} />
              <path d={arc(from, to, BAND)} className={s.zoneFill} />
              <path d={`M${pt(turnOf(r.center), BAND - 15)} L${pt(turnOf(r.center), BAND + 15)}`} className={s.centre} />
            </g>
            {Array.from({ length: ROUNDS }, (_, i) => {
              const x = results[i];
              const [cx, cy] = pt(223.5 - i * 9.667, 119).split(",");
              return <circle key={i} cx={cx} cy={cy} r="6.6" className={s.lamp} data-state={x ? (x.perfect ? "perfect" : x.hit ? "hit" : "miss") : i === index ? "now" : undefined} />;
            })}
          </svg>
          <span ref={trailRef} className={s.trail} aria-hidden />
          <div ref={needleRef} className={s.needle} data-testid="sweetspot-needle" style={{ transform: `rotate(${stoppedAt.toFixed(2)}deg)` }}>
            <svg viewBox="0 0 300 300" aria-hidden>
              <path d="M147.6,24 H152.4 L159.5,150 L150,174 L140.5,150Z" className={s.needleEdge} />
              <path d="M149,28 H151 L157.6,150 L150,170 L142.4,150Z" fill="url(#sweetspot-needle)" />
            </svg>
          </div>
          <svg viewBox="0 0 300 300" className={s.face} aria-hidden>
            <circle cx="150" cy="152.5" r="21" className={s.groove} />
            <circle cx="150" cy="150" r="20" fill="url(#sweetspot-hub)" stroke="#fff0b4" strokeWidth="1.4" />
            <ellipse cx="143" cy="142" rx="6" ry="4" fill="#fff" transform="rotate(-36 143 142)" />
          </svg>
          <span className={s.tapHint}>
            {phase === "run" ? (
              <>
                Tap to stop it<span className={k.keys}>, or press Space</span>
              </>
            ) : res?.perfect ? (
              "Dead centre"
            ) : res && res.off !== null ? (
              `${res.off.toFixed(1)}% from centre`
            ) : (
              ""
            )}
          </span>
          {res?.hit && (
            <span className={s.fx} style={{ "--x": `${tipX}%`, "--y": `${tipY}%` } as CSSProperties} aria-hidden>
              <svg viewBox="-14 -14 28 28" className={s.star} data-best={res.perfect || undefined}>
                <polygon points={STAR} fill="#fff" />
              </svg>
              <Sparks x={tipX} y={tipY} color={res.perfect ? "#ffd34d" : "#7dffc0"} count={res.perfect ? 22 : 13} spread={res.perfect ? 150 : 92} />
              <FloatText x={50} y={33} text={`+${res.points}`} tone={res.perfect ? "gold" : "good"} />
            </span>
          )}
        </span>
      </button>
    </div>
  );
}
