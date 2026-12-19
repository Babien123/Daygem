"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fitBox, toMap, WORLD } from "@/games/kit/atlas";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { ComboMeter, Spark } from "@/games/kit/Juice";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import { useAnimatedViewBox } from "@/games/kit/useViewBox";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRun, type Hop, HOP_MS, HOPS, scoreHop } from "./logic";
import s from "./CapitalRun.module.css";

type Phase = "ask" | "reveal";

function viewFor(h: Hop, aspect: number, withNext: boolean): [number, number, number, number] {
  const [x0, y0, x1, y1] = h.from.country.box;
  const size = Math.max(x1 - x0, y1 - y0, 14);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const [tx0, ty0, tx1, ty1] = h.to.country.box;
  const pts: [number, number][] = [[x0, y0], [x1, y1], [cx - size * 1.3, cy - size], [cx + size * 1.3, cy + size]];
  // The camera only moves toward the next stop once it's revealed, so it never gives the answer away.
  if (withNext) pts.push([tx0, ty0], [tx1, ty1]);
  return fitBox(pts, aspect, 0.06, 40);
}

export function CapitalRunGame({ seed, onFinish }: GameViewProps) {
  const run = useMemo(() => createRun(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ask");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const h = run[index]!;
  const [aspect, setAspect] = useState(2);
  useEffect(() => setAspect(window.matchMedia("(max-width: 640px)").matches ? 1.4 : 2), []);

  const pick = useCallback(
    (capital: string | null) => {
      if (phase !== "ask") return;
      const a = scoreHop(h, capital, performance.now() - askedAt.current, streakOf(answersRef.current, (x) => x.correct));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
    },
    [phase, h],
  );

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    askedAt.current = performance.now();
    setPhase("ask");
  }, [index]);

  useEffect(() => {
    if (phase !== "ask") return;
    const id = window.setTimeout(() => pick(null), HOP_MS);
    return () => window.clearTimeout(id);
  }, [phase, pick]);

  const next = useCallback(() => {
    if (index + 1 < HOPS) setIndex(index + 1);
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
      if (phase === "ask" && k >= 1 && k <= 4) pick(h.options[k - 1]!.capital);
      if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pick, next, h]);

  const vb = useAnimatedViewBox(useMemo(() => viewFor(h, aspect, phase === "reveal"), [h, aspect, phase]), 800);
  const a = phase === "reveal" ? answers[index] : undefined;
  // The trip so far: every stop reached, plus this hop once it's revealed.
  const reached = run.slice(0, index + (phase === "reveal" ? 1 : 0)).map((x) => x.to);
  const stops = [run[0]!.from, ...reached];
  const route = stops.map((st) => toMap(st.country.c));
  const visited = new Set(stops.map((st) => st.country.name));
  const unit = vb[2] / 100;

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={HOPS}
        label="Hop"
        prompt={
          phase === "ask" ? (
            <>From <b>{h.from.capital}</b>, hop across a border</>
          ) : a?.correct ? (
            <PointsLine points={a.points} parts={["100 stop", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <span className={s.bad}><MissSound />{a?.picked ? "No border there" : "Time's up"} · on to {h.to.capital}</span>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: HOP_MS } : null}
      />
      <ComboMeter streak={streakOf(answers, (x) => x.correct)} multiplier={comboMultiplier(streakOf(answers, (x) => x.correct))} />

      <div className={s.stage} data-phase={phase}>
        <svg viewBox={vb.join(" ")} className={s.map} aria-hidden>
          {WORLD.countries.map((c) => (
            <path
              key={c.name}
              d={c.d}
              data-state={c.name === h.from.country.name ? "here" : phase === "reveal" && c.name === h.to.country.name ? (a?.correct ? "next" : "missed") : visited.has(c.name) ? "visited" : undefined}
            />
          ))}
          <polyline points={route.map((p) => p.join(",")).join(" ")} className={s.route} style={{ strokeWidth: unit * 0.5 }} />
          {route.map(([x, y], k) => (
            <circle key={k} cx={x} cy={y} r={unit * (k === route.length - 1 ? 1.1 : 0.7)} className={s.stop} data-last={k === route.length - 1 || undefined} />
          ))}
          {phase === "reveal" && (
            <text x={route[route.length - 1]![0]} y={route[route.length - 1]![1] - unit * 2.2} className={s.name} style={{ fontSize: unit * 3.2, strokeWidth: unit * 0.7 }} textAnchor="middle">
              {h.to.capital}
            </text>
          )}
        </svg>
        <div className={s.here} key={`h${index}`}>
          <span className="eyebrow">You're in</span>
          <b>{h.from.capital}</b>
          <span className={s.country}>{h.from.country.label}</span>
        </div>
        <ol className={s.trail} aria-label="Trip so far">
          {Array.from({ length: HOPS }, (_, k) => (
            <li key={k} data-state={k < answers.length ? (answers[k]!.correct ? "ok" : "bad") : k === index ? "now" : undefined} />
          ))}
        </ol>
      </div>

      <div className={s.options} key={`o${index}`}>
        {h.options.map((o, k) => {
          const state = phase === "ask" ? "idle" : o === h.to ? "answer" : o.capital === a?.picked ? "picked" : "dim";
          return (
            <button key={o.capital} type="button" className={s.opt} data-state={state} onClick={() => pick(o.capital)} disabled={phase !== "ask"} style={{ animationDelay: `${150 + k * 60}ms` }}>
              <span className={s.key}>{k + 1}</span>
              <span className={s.cap}>{o.capital}</span>
              {phase === "reveal" && <span className={s.country}>{o.country.label}</span>}
              {state === "answer" && a?.correct && <Spark tone={a.multiplier >= 1.3 ? "great" : "good"} />}
            </button>
          );
        })}
      </div>
      <div className={s.footer}>
        <span className={s.hint}>{phase === "ask" ? "Land borders only. Three of these are close, but not next door." : `${h.from.country.label} borders ${h.to.country.label}.`}</span>
        {phase === "reveal" && (
          <button type="button" className={s.next} onClick={next} ref={focusNoScroll}>
            {index + 1 < HOPS ? "Next hop" : "See results"} →
          </button>
        )}
      </div>
    </div>
  );
}
