"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fitBox, greatCirclePath, toMap, WORLD } from "@/games/kit/atlas";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { ComboMeter, Spark } from "@/games/kit/Juice";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import { useAnimatedViewBox } from "@/games/kit/useViewBox";
import { WorldMap } from "@/games/kit/WorldMap";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, ll, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import s from "./Nearer.module.css";

type Phase = "ask" | "reveal";
const WORLD_VIEW: [number, number, number, number] = [0, 20, WORLD.width, WORLD.height - 40];
const ASPECT = WORLD.width / (WORLD.height - 40);

export function NearerGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ask");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;

  const pick = useCallback(
    (k: 0 | 1 | null) => {
      if (phase !== "ask") return;
      const a = scoreAnswer(r, k, performance.now() - askedAt.current, streakOf(answersRef.current, (x) => x.correct));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
    },
    [phase, r],
  );

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    askedAt.current = performance.now();
    setPhase("ask");
  }, [index]);

  useEffect(() => {
    if (phase !== "ask") return;
    const id = window.setTimeout(() => pick(null), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [phase, pick]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) setIndex(index + 1);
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
      if (phase === "ask" && (e.key === "1" || e.key === "ArrowLeft")) pick(0);
      if (phase === "ask" && (e.key === "2" || e.key === "ArrowRight")) pick(1);
      if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pick, next]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const pts = [r.from, ...r.options].map((c) => toMap(ll(c)));
  const target = useMemo(
    () => (phase === "reveal" ? fitBox([toMap(ll(r.from)), toMap(ll(r.options[0])), toMap(ll(r.options[1]))], ASPECT, 0.22, 90) : WORLD_VIEW),
    [phase, r],
  );
  const vb = useAnimatedViewBox(target, 650);
  const unit = vb[2] / 100;

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "ask" ? (
            <>Which is closer to <b>{r.from.name}</b>?</>
          ) : a?.correct ? (
            <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <span className={s.bad}><MissSound />{a?.picked === null ? "Time's up" : "Not this time"} · {r.options[r.answer].name} is closer</span>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <ComboMeter streak={streakOf(answers, (x) => x.correct)} multiplier={comboMultiplier(streakOf(answers, (x) => x.correct))} />

      <div className={s.stage} data-phase={phase}>
        <WorldMap viewBox={vb}>
          {phase === "reveal" &&
            r.options.map((o, k) => (
              <path
                key={`${index}-${k}`}
                d={greatCirclePath(ll(r.from), ll(o))}
                className={s.route}
                data-win={k === r.answer || undefined}
                pathLength={1}
                style={{ strokeWidth: unit * 0.55 }}
              />
            ))}
          {pts.map(([x, y], k) => (
            <g key={`${index}-${k}`} className={s.pin} data-kind={k === 0 ? "from" : phase === "reveal" ? (k - 1 === r.answer ? "win" : "lose") : "hidden"}>
              <circle cx={x} cy={y} r={unit * 2.6} className={s.halo} />
              <circle cx={x} cy={y} r={unit * 0.95} />
            </g>
          ))}
          {phase === "reveal" &&
            [r.from, ...r.options].map((c, k) => {
              const [x, y] = pts[k]!;
              return (
                <text key={`${index}-t${k}`} x={x} y={y - unit * 2.6} className={s.name} style={{ fontSize: unit * 2.8, strokeWidth: unit * 2.8 * 0.22 }} textAnchor="middle">
                  {c.name}
                </text>
              );
            })}
        </WorldMap>
        <div className={s.from} key={`f${index}`}>
          <span className="eyebrow">From</span>
          <b>{r.from.name}</b>
          <span className={s.country}>{r.from.country}</span>
        </div>
      </div>

      <div className={s.options} key={`o${index}`}>
        {r.options.map((o, k) => {
          const state = phase === "ask" ? "idle" : k === r.answer ? "answer" : k === a?.picked ? "picked" : "dim";
          return (
            <button key={o.name} type="button" className={s.opt} data-state={state} onClick={() => pick(k as 0 | 1)} disabled={phase !== "ask"} style={{ animationDelay: `${120 + k * 70}ms` }}>
              <span className={s.key}>{k === 0 ? "←" : "→"}</span>
              <span className={s.city}>{o.name}</span>
              <span className={s.country}>{o.country}</span>
              {phase === "reveal" && <span className={`${s.km} num`}>{r.km[k]!.toLocaleString("en-US")} km</span>}
              {state === "answer" && a?.correct && <Spark tone={a.multiplier >= 1.3 ? "great" : "good"} />}
            </button>
          );
        })}
      </div>
      <div className={s.footer}>
        <span className={s.hint}>{phase === "ask" ? "Straight line over the globe, not along the flat map." : `Great-circle routes from ${r.from.name}.`}</span>
        {phase === "reveal" && (
          <button type="button" className={s.next} onClick={next} ref={focusNoScroll}>
            {index + 1 < ROUNDS ? "Next" : "See results"} →
          </button>
        )}
      </div>
    </div>
  );
}
