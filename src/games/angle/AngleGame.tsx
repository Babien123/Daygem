"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Ball, Bar, Rod, Shades } from "@/games/kit/estimation-art";
import { Compare, Setter, type Tone, tierOf } from "@/games/kit/estimation-kit";
import ui from "@/games/kit/EstimationUi.module.css";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps } from "@/platform/types";
import { createRounds, type Guess, ROUNDS, scoreGuess, verdict } from "./logic";
import { Sunset } from "./Sunset";
import s from "./Angle.module.css";

const R = 44;
const rad = (d: number) => (d * Math.PI) / 180;
const pt = (deg: number, len: number) => [50 + Math.cos(rad(deg)) * len, 50 - Math.sin(rad(deg)) * len] as const;

/** The arc from the first arm, counter-clockwise. With `slice` it is closed to the hinge, like a piece of pie. */
function arcPath(start: number, sweep: number, r: number, slice = false) {
  const [x0, y0] = pt(start, r);
  const [x1, y1] = pt(start + sweep, r);
  const arc = `A${r} ${r} 0 ${sweep > 180 ? 1 : 0} 0 ${x1} ${y1}`;
  return slice ? `M50 50 L${x0} ${y0} ${arc} Z` : `M${x0} ${y0} ${arc}`;
}

export function AngleGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [guess, setGuess] = useState(90);
  const [results, setResults] = useState<Guess[]>([]);
  const [phase, setPhase] = useState<"guess" | "reveal">("guess");
  const [sweep, setSweep] = useState(0);
  const resultsRef = useRef<Guess[]>([]);
  const start = useRef(0);
  const finished = useRef(false);
  const id = useId().replace(/:/g, "");
  const r = rounds[index]!;

  useEffect(() => {
    if (!start.current) start.current = performance.now();
  }, []);

  const lock = () => {
    if (phase !== "guess") return;
    const g = scoreGuess(r, guess);
    resultsRef.current = [...resultsRef.current, g];
    setResults(resultsRef.current);
    setPhase("reveal");
  };

  // Animate the true angle sweeping open on reveal.
  useEffect(() => {
    if (phase !== "reveal") return setSweep(0);
    let raf = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      const t = Math.min(1, Math.max(0, now - t0) / 700);
      setSweep(r.deg * (1 - (1 - t) ** 3));
      if (t < 1) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [phase, r.deg]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      setIndex(index + 1);
      setGuess(index + 1 >= 4 ? 180 : 90);
      setPhase("guess");
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - start.current) });
  }, [index, onFinish]);

  const big = index >= 4;
  const max = big ? 355 : 175;
  const turn = (by: number) => setGuess((g) => Math.max(5, Math.min(max, g + by)));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "guess") {
        // On the slider itself the browser moves it.
        if ((e.target as HTMLElement | null)?.tagName !== "INPUT") {
          if (e.key === "ArrowRight" || e.key === "ArrowUp") turn(e.shiftKey ? 10 : 1);
          if (e.key === "ArrowLeft" || e.key === "ArrowDown") turn(e.shiftKey ? -10 : -1);
        }
        if (e.key === "Enter") lock();
      } else if (e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase === "reveal" ? results[index] : undefined;
  const tone: Tone = !res || res.off <= 6 ? "good" : res.off <= 14 ? "near" : "bad";
  const arms = [
    { deg: r.start, len: R * r.armA },
    { deg: r.start + r.deg, len: R * r.armB },
  ];
  // The question mark stands between the arms, further out the narrower the corner is. Too narrow and there is none.
  const room = Math.max(15, 9 / Math.sin(rad(Math.min(90, r.deg / 2))));
  const [qx, qy] = pt(r.start + r.deg / 2, room);
  const [gx, gy] = pt(r.start + (res?.guess ?? 0), 47);

  return (
    <div className={ui.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={res ? <PointsLine points={res.points} parts={[verdict(res.off)]} multiplier={1} missText={`${res.off}° off`} /> : index === 4 ? "Now the big ones" : "How many degrees?"}
        score={sumPoints(results)}
      />
      <div className={ui.split}>
        <div className={`${k.stage} ${ui.board} ${s.sky}`} data-tier={res ? tierOf(res.off <= 2 ? "perfect" : tone) : undefined} data-testid="angle-stage" data-answer={r.deg}>
          <Sunset />
          <svg viewBox="-2 -2 104 104" className={ui.svg} key={index} aria-hidden>
            <Shades id={id} hues={["ivory", "gold", "ruby", "green"]} />
            <defs>
              <radialGradient id={`${id}-slice`} gradientUnits="userSpaceOnUse" cx="50" cy="50" r="36">
                <stop offset="0" stopColor="#ff9c14" stopOpacity={0} />
                <stop offset="1" stopColor="#ff9c14" />
              </radialGradient>
              <radialGradient id={`${id}-plate`} cx="0.42" cy="0.34" r="0.74" className={s.plate}>
                <stop offset="0" />
                <stop offset="1" />
              </radialGradient>
            </defs>
            <circle cx="50" cy="50" r="49" fill={`url(#${id}-plate)`} />
            <circle cx="50" cy="50" r="49" className={s.edge} />
            {/* A protractor comes up with the answer, turned so that it starts at the first arm. */}
            {res && (
              <g className={s.scale}>
                {Array.from({ length: 36 }, (_, i) => {
                  const long = i % 9 === 0;
                  const [x0, y0] = pt(r.start + i * 10, long ? 43.5 : 45.8);
                  const [x1, y1] = pt(r.start + i * 10, 48.2);
                  return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} data-long={long || undefined} />;
                })}
              </g>
            )}
            {/* The corner that is asked for, and then its true size. */}
            <path d={arcPath(r.start, r.deg, 26, true)} className={s.ask} data-gone={res ? "" : undefined} />
            <path d={arcPath(r.start, r.deg, 26)} className={s.askLine} data-gone={res ? "" : undefined} />
            {res && sweep > 0 && <path d={arcPath(r.start, sweep, 36, true)} fill="#ffd650" />}
            {res && sweep > 0 && <path d={arcPath(r.start, sweep, 36, true)} fill={`url(#${id}-slice)`} className={s.slice} />}
            {res && (
              <g className={s.guess}>
                <line x1="50" y1="50" x2={gx} y2={gy} />
                <Ball id={id} hue={tone === "good" ? "green" : tone === "near" ? "gold" : "ruby"} x={gx} y={gy} r={2.6} />
              </g>
            )}
            <g className={s.shade} transform="translate(0.6 2.4)">
              {arms.map((a) => (
                <Rod key={a.deg} x={50} y={50} deg={-a.deg} len={a.len} width={5.4} back={2.7} fill="currentColor" />
              ))}
            </g>
            {arms.map((a) => (
              <g key={a.deg}>
                <Bar id={id} hue="ivory" x={50} y={50} deg={-a.deg} len={a.len} width={5.4} back={2.7} />
                <circle cx={pt(a.deg, a.len - 2.6)[0]} cy={pt(a.deg, a.len - 2.6)[1]} r="0.95" className={s.hole} />
              </g>
            ))}
            <circle cx="50" cy="50" r="5.2" className={s.hingeEdge} />
            <Ball id={id} hue="gold" x={50} y={50} r={4.4} />
            {!res && room < 43 && (
              <text x={qx} y={qy} className={s.q} textAnchor="middle" dominantBaseline="central">
                ?°
              </text>
            )}
          </svg>
        </div>
        <div className={ui.side}>
          <div className={ui.dock}>
            {res ? (
              <Compare tone={tone} you={`${res.guess}°`} truth={`${r.deg}°`} />
            ) : (
              <Setter
                value={`${guess}°`}
                at={guess}
                min={5}
                max={max}
                onAt={setGuess}
                onStep={turn}
                label="Your estimate in degrees"
                less="One degree less"
                more="One degree more"
                marks={(big ? [90, 180, 270] : [45, 90, 135]).map((d) => ({ at: (d - 5) / (max - 5), text: `${d}°` }))}
                testId="angle-guess"
              />
            )}
          </div>
          {res ? (
            <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
              {index + 1 < ROUNDS ? "Next angle" : "See results"} →
            </button>
          ) : (
            <button type="button" className={k.next} onClick={lock}>
              Lock in {guess}°
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
