"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { fitBox, toMap, WORLD } from "@/games/kit/atlas";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { ComboMeter, Spark } from "@/games/kit/Juice";
import { Lifted, MapBoard } from "@/games/kit/MapBoard";
import m from "@/games/kit/MapBoard.module.css";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRun, type Hop, HOP_MS, HOPS, scoreHop } from "./logic";
import s from "./CapitalRun.module.css";

type Phase = "ask" | "reveal";
const SHAPE = new Map(WORLD.countries.map((c) => [c.name, c.d]));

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

  useLayoutEffect(() => {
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

  const a = phase === "reveal" ? answers[index] : undefined;
  const streak = streakOf(answers, (x) => x.correct);
  // The trip so far: every stop reached, plus this hop once it's revealed.
  const reached = run.slice(0, index + (phase === "reveal" ? 1 : 0)).map((x) => x.to);
  const stops = [run[0]!.from, ...reached];
  const route = stops.map((st) => toMap(st.country.c));
  const states = useMemo(() => Object.fromEntries(run.slice(0, index).map((x) => [x.from.country.name, "visited"])), [run, index]);
  const here = route[route.length - 1]!;

  return (
    <div className={m.game}>
      <GameHud
        round={index + 1}
        rounds={HOPS}
        label="Hop"
        prompt={
          phase === "ask" ? (
            <>From <b className={s.from}>{h.from.capital}</b>, hop across a border</>
          ) : a?.correct ? (
            <PointsLine points={a.points} parts={["100 stop", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <Miss>{a?.picked ? "No border there" : "Time's up"} · on to {h.to.capital}</Miss>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: HOP_MS } : null}
      />
      <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />

      <div className={k.duo}>
        <MapBoard
          sea="ember"
          land="violet"
          className={s.board}
          view={(aspect) => viewFor(h, aspect, phase === "reveal")}
          ms={800}
          states={states}
          data-phase={phase}
          over={
            <div className={m.place} key={`h${index}`}>
              You're in <b>{h.from.capital}</b> {h.from.country.label}
            </div>
          }
        >
          {(u) => (
            <>
              <Lifted key={`f${index}`} d={SHAPE.get(h.from.country.name)!} u={u} hue="teal" lift={3} />
              {phase === "reveal" && <Lifted key={`t${index}`} d={SHAPE.get(h.to.country.name)!} u={u} hue={a?.correct ? "good" : "near"} />}
              <polyline points={route.map((p) => p.join(",")).join(" ")} className={m.routeUnder} strokeWidth={9 * u} />
              <polyline points={route.map((p) => p.join(",")).join(" ")} className={s.route} />
              {route.slice(0, -1).map(([x, y], n) => (
                <circle key={n} cx={x} cy={y} r={u * 5.5} className={s.stop} />
              ))}
              {/* You, hopping from capital to capital. */}
              <g className={s.you} style={{ transform: `translate(${here[0]}px, ${here[1]}px)` }}>
                <g transform={`scale(${u * 1.15})`}>
                  <ellipse rx="8" ry="3.4" className={m.pinShade} />
                  <g key={reached.length} className={s.hop}>
                    <path d="M0 0C-2.2-7-12-12.6-12-22.6A12 12 0 1 1 12-22.6C12-12.6 2.2-7 0 0Z" className={s.pin} />
                    <path d="M0-29.8l2.1 4.4 4.8.6-3.5 3.3.9 4.8L0-19l-4.3 2.3.9-4.8-3.5-3.3 4.8-.6Z" className={s.star} />
                  </g>
                  {phase === "reveal" && (
                    <text y={-42} className={m.name} key={`n${index}`}>
                      {h.to.capital}
                    </text>
                  )}
                </g>
              </g>
            </>
          )}
        </MapBoard>

        <div>
          <div className={m.answers} data-column key={`o${index}`}>
            {h.options.map((o, n) => {
              const state = phase === "ask" ? "idle" : o === h.to ? "answer" : o.capital === a?.picked ? "picked" : "dim";
              return (
                <button key={o.capital} type="button" className={`${k.option} ${m.answer} ${s.opt}`} data-state={state} onClick={() => pick(o.capital)} disabled={phase !== "ask"} style={{ animationDelay: phase === "ask" ? `${150 + n * 60}ms` : undefined }}>
                  <span className={`${k.keycap} ${m.cap}`}>{n + 1}</span>
                  <span>{o.capital}</span>
                  {phase === "reveal" && <small>{o.country.label}</small>}
                  {state === "answer" && a?.correct && <Spark tone={a.multiplier >= 1.3 ? "great" : "good"} />}
                </button>
              );
            })}
          </div>
          <div className={m.foot}>
            {phase === "ask" ? (
              <p className={k.hint}>Land borders only. Three of these are close, but not next door.</p>
            ) : (
              <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
                {index + 1 < HOPS ? "Next hop" : "See results"} →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
