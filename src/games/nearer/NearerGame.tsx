"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { greatCirclePath, toMap } from "@/games/kit/atlas";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { ComboMeter, Spark } from "@/games/kit/Juice";
import { fitPins, MapBoard, MapPins, Route, worldBox } from "@/games/kit/MapBoard";
import m from "@/games/kit/MapBoard.module.css";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, ll, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import s from "./Nearer.module.css";

type Phase = "ask" | "reveal";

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

  useLayoutEffect(() => {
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
  const streak = streakOf(answers, (x) => x.correct);
  const from = toMap(ll(r.from));
  const spots = r.options.map((o) => toMap(ll(o)));

  return (
    <div className={m.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "ask" ? (
            <>Which is closer to <b className={s.from}>{r.from.name}</b>?</>
          ) : a?.correct ? (
            <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <Miss>{a?.picked === null ? "Time's up" : "Not this time"} · {r.options[r.answer].name} is closer</Miss>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />

      <div className={k.duo}>
        <MapBoard
          sea="violet"
          land="indigo"
          className={s.board}
          view={(aspect, size) => (phase === "reveal" ? fitPins([from, ...spots], size) : worldBox(aspect, from))}
          data-phase={phase}
          over={
            <div className={m.place} data-at="bottom" key={`f${index}`}>
              From <b>{r.from.name}</b> {r.from.country}
            </div>
          }
        >
          {(u, box) => (
            <>
              {phase === "reveal" &&
                r.options.map((o, n) => {
                  const d = greatCirclePath(ll(r.from), ll(o));
                  return (
                    <Route key={`${index}-${n}`} d={d} u={u} width={n === r.answer ? 6 : 4} delay={250 + n * 120} colour={n === r.answer ? "#5df5b4" : "#ff7f92"} />
                  );
                })}
              <MapPins
                u={u}
                box={box}
                pins={[
                  ...(phase === "reveal" ? spots.map(([x, y], n) => ({ id: `${index}-p${n}`, x, y, tone: n === r.answer ? ("good" as const) : ("bad" as const), delay: 500 + n * 120, label: r.options[n]!.name })) : []),
                  { id: `${index}-from`, x: from[0], y: from[1], tone: "gold", size: 1.15, ring: true, label: phase === "reveal" ? r.from.name : undefined },
                ]}
              />
            </>
          )}
        </MapBoard>

        <div>
          <div className={m.answers} data-column key={`o${index}`}>
            {r.options.map((o, n) => {
              const state = phase === "ask" ? "idle" : n === r.answer ? "answer" : n === a?.picked ? "picked" : "dim";
              return (
                <button key={o.name} type="button" className={`${k.option} ${m.answer}`} data-state={state} onClick={() => pick(n as 0 | 1)} disabled={phase !== "ask"} style={{ animationDelay: phase === "ask" ? `${120 + n * 70}ms` : undefined }}>
                  <span className={`${k.keycap} ${m.cap}`}>{n === 0 ? "←" : "→"}</span>
                  <span>{o.name}</span>
                  <small>{o.country}</small>
                  {phase === "reveal" && <span className={m.fact}>{r.km[n]!.toLocaleString("en-US")} km</span>}
                  {state === "answer" && a?.correct && <Spark tone={a.multiplier >= 1.3 ? "great" : "good"} />}
                </button>
              );
            })}
          </div>
          <div className={m.foot}>
            {phase === "ask" ? (
              <p className={k.hint}>Straight line over the globe, not along the flat map.</p>
            ) : (
              <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
                {index + 1 < ROUNDS ? "Next" : "See results"} →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
