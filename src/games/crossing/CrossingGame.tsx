"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fitBox, polyline, toMap, WORLD } from "@/games/kit/atlas";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { type Box, growTo, MapBoard, MapPin } from "@/games/kit/MapBoard";
import m from "@/games/kit/MapBoard.module.css";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, labelOf, ROUND_MS, ROUNDS, type Round, scoreAnswer } from "./logic";
import s from "./Crossing.module.css";

type Phase = "ask" | "reveal";
const FULL: Box = [0, 10, WORLD.width, WORLD.height - 20];

function viewFor(r: Round, aspect: number): Box {
  if (r.line.kind !== "flight") return growTo(FULL, aspect);
  const pts = r.line.pts.map(toMap);
  // A route that wraps around the map edge needs the whole world.
  for (let k = 1; k < pts.length; k++) if (Math.abs(pts[k]![0] - pts[k - 1]![0]) > WORLD.width / 2) return growTo(FULL, aspect);
  const b = fitBox(pts, aspect, 0.14, 260);
  return b[2] >= FULL[2] ? growTo(FULL, aspect) : b;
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

  const d = useMemo(() => polyline(r.line.pts), [r]);
  const ends = r.line.kind === "flight" ? [r.line.pts[0]!, r.line.pts[r.line.pts.length - 1]!].map(toMap) : [];
  const also = r.line.yes.filter((n) => !r.options.includes(n)).slice(0, 4).map(labelOf).join(", ");

  return (
    <div className={m.game}>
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

      <div className={k.duo}>
        <MapBoard
          sea="blue"
          land="indigo"
          className={s.board}
          view={(aspect) => viewFor(r, aspect)}
          ms={700}
          states={states}
          data-phase={phase}
          svgProps={{ "aria-hidden": true, "data-testid": "crossing-map" }}
          over={
            <div className={`${m.place} ${s.title}`} key={`l${index}`}>
              {r.line.kind === "parallel" ? "Parallel" : r.line.kind === "meridian" ? "Meridian" : "Flight, shortest route"} <b>{r.line.label}</b>
            </div>
          }
        >
          {(u) => (
            <g key={index} style={{ ["--delay" as string]: "240ms" }}>
              <path d={d} className={m.routeUnder} />
              <path d={d} className={`${m.route} ${s.line}`} pathLength={1} />
              {ends.map(([x, y], n) => (
                <MapPin key={n} x={x} y={y} u={u} tone="amber" delay={n * 700} dot />
              ))}
              {r.line.kind === "flight" && (
                <g className={s.plane} style={{ offsetPath: `path("${d}")` }}>
                  <path transform={`rotate(90) scale(${(u * 1.35).toFixed(4)})`} d="M0-13c1.6 0 2.4 2.2 2.4 5v3.4L12 2v3L2.4 2.2V8l3.2 2.6v2.2L0 11.2l-5.6 1.6v-2.2L-2.4 8V2.2L-12 5V2l9.6-6.6V-8c0-2.8.8-5 2.4-5Z" />
                </g>
              )}
            </g>
          )}
        </MapBoard>

        <div>
          <div className={m.answers} data-many key={`o${index}`}>
            {r.options.map((n, i) => {
              const state = phase === "ask" ? (picked.includes(n) ? "on" : "off") : states[n];
              return (
                <button key={n} type="button" className={`${k.option} ${m.answer} ${s.opt}`} data-testid="crossing-opt" data-state={state} aria-pressed={picked.includes(n)} onClick={() => toggle(n)} disabled={phase !== "ask"} style={{ animationDelay: state === "off" ? `${80 + i * 40}ms` : undefined }}>
                  <span className={`${k.keycap} ${m.cap} ${s.cap}`}>{i + 1}</span>
                  {labelOf(n)}
                  {phase === "reveal" && <small>{r.answer.includes(n) ? "crosses" : "misses"}</small>}
                </button>
              );
            })}
          </div>
          <div className={m.foot}>
            <p className={k.hint}>{phase === "ask" ? (picked.length ? `${picked.length} picked` : "Tap all that apply") : also ? `It also crosses ${also}.` : "It crosses nothing else."}</p>
            {phase === "ask" ? (
              <button type="button" className={k.next} onClick={check}>
                Check
              </button>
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
