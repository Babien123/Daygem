"use client";

import { geoPath } from "d3-geo";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, scrollGameIntoView, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import { mapProjection, WORLD } from "@/games/pinpoint/logic";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, formatKm, ROUND_MS, ROUNDS, roundKm, scoreGuess, toKm } from "./logic";
import s from "./Ballpark.module.css";

type Phase = "guess" | "reveal";
const START = 0.5;

function useCount(target: number, run: boolean) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!run) return setV(0);
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 900);
      setV(target * (1 - (1 - k) ** 3));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, run]);
  return v;
}

export function BallparkGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const projection = useMemo(() => mapProjection(), []);
  const pathGen = useMemo(() => geoPath(projection), [projection]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("guess");
  const [v, setV] = useState(START);
  const [touched, setTouched] = useState(false);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const vRef = useRef(START);
  const touchedRef = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const round = rounds[index]!;
  const last = index === ROUNDS - 1;

  const lockIn = useCallback(() => {
    setPhase((ph) => {
      if (ph !== "guess") return ph;
      const a = scoreGuess(round.km, touchedRef.current ? roundKm(toKm(vRef.current)) : null);
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      return "reveal";
    });
  }, [round]);

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    vRef.current = START;
    touchedRef.current = false;
    setV(START);
    setTouched(false);
    setPhase("guess");
    const id = window.setTimeout(lockIn, ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index, lockIn]);

  const next = useCallback(() => {
    if (!last) {
      setIndex((i) => i + 1);
      scrollGameIntoView(rootRef.current);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({
      score: sumPoints(all),
      rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
      durationMs: Math.round(performance.now() - gameStart.current),
    });
  }, [last, onFinish]);

  const setSlider = (x: number) => {
    vRef.current = x;
    touchedRef.current = true;
    setV(x);
    setTouched(true);
  };

  const guessKm = roundKm(toKm(v));
  const ans = phase === "reveal" ? answers[index] : undefined;
  const counted = useCount(round.km, phase === "reveal");
  const A = projection([round.a.lon, round.a.lat])!;
  const B = projection([round.b.lon, round.b.lat])!;
  const arc = pathGen({ type: "LineString", coordinates: [[round.a.lon, round.a.lat], [round.b.lon, round.b.lat]] }) ?? "";
  const tone = ans?.off == null ? "off" : Math.abs(ans.off) <= 0.1 ? "good" : Math.abs(ans.off) <= 0.3 ? "ok" : "off";

  // View box: frame both cities with margin, but never zoom in too far.
  const pad = 140;
  const minX = Math.max(0, Math.min(A[0], B[0]) - pad);
  const maxX = Math.min(WORLD.width, Math.max(A[0], B[0]) + pad);
  const w = Math.max(maxX - minX, 520);
  const cx = (minX + maxX) / 2;
  const vx = Math.max(0, Math.min(WORLD.width - w, cx - w / 2));
  const h = Math.min(WORLD.height, w * 0.52);
  const cy = (A[1] + B[1]) / 2;
  const vy = Math.max(0, Math.min(WORLD.height - h, cy - h / 2));

  return (
    <div className={s.game} ref={rootRef}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "guess" ? (
            "How far apart?"
          ) : (
            <PointsLine points={ans?.points ?? 0} parts={[ans?.off == null ? "no guess" : `${Math.abs(Math.round(ans.off * 100))}% ${ans.off > 0 ? "too far" : "too short"}`]} multiplier={1} missText="+0 · way off" />
          )
        }
        score={sumPoints(answers)}
        timer={phase === "guess" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      <div className={s.cities} key={`c${index}`}>
        <City name={round.a.name} country={round.a.country} side="a" />
        <span className={s.dash} aria-hidden>
          <span />
        </span>
        <City name={round.b.name} country={round.b.country} side="b" />
      </div>

      <div className={s.mapWrap} data-phase={phase}>
        <svg viewBox={`${vx} ${vy} ${w} ${h}`} className={s.map} role="img" aria-label={`Map with ${round.a.name} and ${round.b.name}`}>
          <g className={s.land}>
            {WORLD.countries.map((c) => (
              <path key={c.name} d={c.d} />
            ))}
          </g>
          {phase === "reveal" && <path d={arc} className={s.arc} style={{ strokeWidth: w / 260 }} pathLength={1} />}
          {[A, B].map((p, i) => (
            <g key={i} transform={`translate(${p[0]} ${p[1]})`}>
              <circle r={w / 75} className={s.pulse} />
              <circle r={w / 160} className={s.dot} data-side={i ? "b" : "a"} />
            </g>
          ))}
        </svg>
      </div>

      {phase === "guess" ? (
        <div className={s.controls}>
          <div className={s.readout}>
            <span className={`${s.km} num`} data-touched={touched}>
              {guessKm.toLocaleString("en-US")}
            </span>
            <span className={s.unit}>km</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.001}
            value={v}
            onChange={(e) => setSlider(Number(e.target.value))}
            className={s.slider}
            aria-label="Your distance guess"
          />
          <div className={s.scale} aria-hidden>
            {[100, 500, 1000, 5000, 20000].map((k) => (
              <span key={k} style={{ left: `${(Math.log(k / 100) / Math.log(200)) * 100}%` }}>
                {k >= 1000 ? `${k / 1000}k` : k}
              </span>
            ))}
          </div>
          <button type="button" className={s.go} onClick={lockIn} disabled={!touched}>
            Lock in
          </button>
        </div>
      ) : (
        <div className={s.reveal} data-tone={tone}>
          <div className={s.compare}>
            <div>
              <span className="eyebrow">Real distance</span>
              <span className={`${s.big} num`}>{formatKm(counted)}</span>
            </div>
            <div>
              <span className="eyebrow">You said</span>
              <span className={`${s.mid} num`}>{ans?.guessKm ? formatKm(ans.guessKm) : "–"}</span>
            </div>
          </div>
          <button type="button" className={s.go} onClick={next} ref={focusNoScroll}>
            {last ? "See results" : "Next"} →
          </button>
        </div>
      )}
    </div>
  );
}

function City({ name, country, side }: { name: string; country: string; side: "a" | "b" }) {
  return (
    <div className={s.city} data-side={side}>
      <span className={s.cityName}>{name}</span>
      <span className={s.country}>{country}</span>
    </div>
  );
}
