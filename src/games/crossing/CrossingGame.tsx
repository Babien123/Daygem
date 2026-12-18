"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fitBox, polyline, toMap, WORLD } from "@/games/kit/atlas";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import { useAnimatedViewBox } from "@/games/kit/useViewBox";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, labelOf, ROUND_MS, ROUNDS, type Round, scoreAnswer } from "./logic";
import s from "./Crossing.module.css";

type Phase = "ask" | "reveal";
const FULL: [number, number, number, number] = [0, 10, WORLD.width, WORLD.height - 20];
const ASPECT = FULL[2] / FULL[3];

/** One path per country, with a state the CSS colours. */
const Countries = memo(function Countries({ states }: { states: Record<string, string> }) {
  return (
    <g className={s.land}>
      {WORLD.countries.map((c) => (
        <path key={c.name} d={c.d} data-state={states[c.name]} />
      ))}
    </g>
  );
});

function viewFor(r: Round): [number, number, number, number] {
  if (r.line.kind !== "flight") return FULL;
  const pts = r.line.pts.map(toMap);
  // A route that wraps around the map edge needs the whole world.
  for (let k = 1; k < pts.length; k++) if (Math.abs(pts[k]![0] - pts[k - 1]![0]) > WORLD.width / 2) return FULL;
  const b = fitBox(pts, ASPECT, 0.14, 260);
  return b[2] >= FULL[2] ? FULL : b;
}

export function CrossingGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(-1);
  const [phase, setPhase] = useState<Phase>("ask");
  const [picked, setPicked] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const pickedRef = useRef<string[]>([]);
  const phaseRef = useRef<Phase>("ask");
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;

  if (shown !== index) {
    setShown(index);
    setPhase("ask");
    setPicked([]);
  }

  const check = useCallback(() => {
    if (phaseRef.current !== "ask") return;
    const a = scoreAnswer(r, pickedRef.current, performance.now() - askedAt.current, streakOf(answersRef.current, (x) => x.perfect));
    answersRef.current = [...answersRef.current, a];
    setAnswers(answersRef.current);
    phaseRef.current = "reveal";
    setPhase("reveal");
  }, [r]);
  const checkRef = useRef(check);
  checkRef.current = check;

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    askedAt.current = performance.now();
    phaseRef.current = "ask";
    pickedRef.current = [];
    const id = window.setTimeout(() => checkRef.current(), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index]);

  const toggle = (n: string) => {
    if (phaseRef.current !== "ask") return;
    const next = pickedRef.current.includes(n) ? pickedRef.current.filter((x) => x !== n) : [...pickedRef.current, n];
    pickedRef.current = next;
    setPicked(next);
  };

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) setIndex(index + 1);
    else if (!finished.current) {
      finished.current = true;
      const all = answersRef.current;
      onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
    }
  }, [index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phaseRef.current === "ask" && /^[1-6]$/.test(e.key)) {
        const n = r.options[Number(e.key) - 1];
        if (n) toggle(n);
      }
      if (e.key === "Enter") {
        e.preventDefault();
        if (phaseRef.current === "ask") checkRef.current();
        else next();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r, next]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const states = useMemo(() => {
    const out: Record<string, string> = {};
    if (phase === "ask") {
      for (const n of picked) out[n] = "picked";
      return out;
    }
    for (const n of r.line.yes) out[n] = "crossed";
    for (const n of r.options) out[n] = r.answer.includes(n) ? (picked.includes(n) ? "hit" : "missed") : picked.includes(n) ? "wrong" : "decoy";
    return out;
  }, [phase, picked, r]);

  const target = useMemo(() => viewFor(r), [r]);
  const vb = useAnimatedViewBox(target, 700);
  const unit = vb[2] / 100;
  const d = useMemo(() => polyline(r.line.pts), [r]);
  const ends = r.line.kind === "flight" ? [r.line.pts[0]!, r.line.pts[r.line.pts.length - 1]!].map(toMap) : [];

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "ask" ? (
            <>Which countries does it cross?</>
          ) : a && a.points > 0 ? (
            <PointsLine points={a.points} parts={a.perfect ? [`${a.right * 60} picks`, "150 perfect", `${a.speed} speed`] : [`${a.right} right`, `${a.wrong} wrong`]} multiplier={a.multiplier} />
          ) : (
            <PointsLine points={0} parts={[]} multiplier={1} missText={a?.picked.length ? "+0 · as many wrong as right" : "+0 · nothing picked"} />
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      <div className={s.title} key={`l${index}`}>
        <span className="eyebrow">{r.line.kind === "parallel" ? "Parallel" : r.line.kind === "meridian" ? "Meridian" : "Flight, shortest route"}</span>
        <b>{r.line.label}</b>
      </div>

      <div className={s.stage} data-phase={phase}>
        <svg viewBox={vb.join(" ")} className={s.map} aria-hidden data-testid="crossing-map">
          <Countries states={states} />
          <path key={`p${index}`} d={d} className={s.line} pathLength={1} style={{ strokeWidth: unit * 0.5 }} />
          {ends.map(([x, y], k) => (
            <circle key={`${index}-${k}`} cx={x} cy={y} r={unit * 0.9} className={s.end} />
          ))}
        </svg>
      </div>

      <div className={s.options} key={`o${index}`}>
        {r.options.map((n, k) => {
          const state = phase === "ask" ? (picked.includes(n) ? "on" : "off") : states[n];
          return (
            <button key={n} type="button" className={s.opt} data-testid="crossing-opt" data-state={state} aria-pressed={picked.includes(n)} onClick={() => toggle(n)} disabled={phase !== "ask"} style={{ animationDelay: `${80 + k * 40}ms` }}>
              <span className={s.key}>{k + 1}</span>
              {labelOf(n)}
              {phase === "reveal" && <span className={s.mark}>{r.answer.includes(n) ? "crosses" : "misses"}</span>}
            </button>
          );
        })}
      </div>

      <div className={s.footer}>
        <span className={s.hint}>{phase === "ask" ? (picked.length ? `${picked.length} picked` : "Tap all that apply") : `It also crosses ${r.line.yes.filter((n) => !r.options.includes(n)).slice(0, 4).map(labelOf).join(", ") || "nothing else"}${r.line.yes.filter((n) => !r.options.includes(n)).length > 4 ? "…" : "."}`}</span>
        {phase === "ask" ? (
          <button type="button" className={s.next} onClick={check}>
            Check
          </button>
        ) : (
          <button type="button" className={s.next} onClick={next} autoFocus>
            {index + 1 < ROUNDS ? "Next" : "See results"} →
          </button>
        )}
      </div>
    </div>
  );
}
