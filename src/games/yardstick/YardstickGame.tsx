"use client";

import { type PointerEvent as ReactPointerEvent, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EstimationVerdict } from "@/games/kit/EstimationVerdict";
import { judgedParts } from "@/games/kit/estimationScore";
import ui from "@/games/kit/EstimationUi.module.css";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createRounds, type Draw, type Round, ROUND_MS, ROUNDS, scoreDraw, target, VIEW_H, VIEW_W } from "./logic";
import s from "./Yardstick.module.css";

type Phase = "ask" | "reveal";
const deg = (rad: number) => (rad * 180) / Math.PI;

function Fins({ r }: { r: Round }) {
  if (r.fins === "none") return null;
  const a = Math.atan2(r.by - r.ay, r.bx - r.ax);
  const out = r.fins === "out" ? 1 : -1;
  const f = 6;
  const ends: [number, number, number][] = [
    [r.ax, r.ay, a + Math.PI],
    [r.bx, r.by, a],
  ];
  return (
    <g className={s.fins}>
      {ends.flatMap(([x, y, along], k) =>
        [-1, 1].map((side) => {
          const t = along + (out > 0 ? 0 : Math.PI) + side * 0.6;
          return <line key={`${k}${side}`} x1={x} y1={y} x2={x + Math.cos(t) * f} y2={y + Math.sin(t) * f} />;
        }),
      )}
    </g>
  );
}

export function YardstickGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ask");
  const [len, setLen] = useState(0);
  const [started, setStarted] = useState(false);
  const [draws, setDraws] = useState<Draw[]>([]);
  const drawsRef = useRef<Draw[]>([]);
  const phaseRef = useRef<Phase>("ask");
  const lenRef = useRef(0);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const dragging = useRef<number | null>(null);
  const lastSound = useRef(0);
  const svgRef = useRef<SVGSVGElement>(null);
  const r = rounds[index]!;
  const cos = Math.cos(r.dir);
  const sin = Math.sin(r.dir);

  useEffect(() => {
    const t = performance.now();
    gameStart.current = t;
    askedAt.current = t;
  }, []);

  const lock = useCallback(() => {
    if (phaseRef.current !== "ask") return;
    const drawn = lenRef.current;
    const d = drawn < 1 ? scoreDraw(r, 0, 0, 0) : scoreDraw(r, drawn, performance.now() - askedAt.current, streakOf(drawsRef.current, (x) => x.kept));
    drawsRef.current = [...drawsRef.current, d];
    setDraws(drawsRef.current);
    phaseRef.current = "reveal";
    setPhase("reveal");
    dragging.current = null;
  }, [r]);
  const lockRef = useRef(lock);
  lockRef.current = lock;

  useEffect(() => {
    if (phase !== "ask") return;
    const id = window.setTimeout(() => {
      sfx.timeUp();
      lockRef.current();
    }, ROUND_MS);
    return () => window.clearTimeout(id);
  }, [phase, index]);

  const next = useCallback(() => {
    if (phaseRef.current !== "reveal") return;
    if (index + 1 < ROUNDS) {
      askedAt.current = performance.now();
      phaseRef.current = "ask";
      lenRef.current = 0;
      setLen(0);
      setStarted(false);
      setPhase("ask");
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = drawsRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  const setTo = (v: number) => {
    const c = Math.max(0, Math.min(r.maxLen, v));
    lenRef.current = c;
    setLen(c);
    const t = performance.now();
    if (t - lastSound.current > 45) {
      lastSound.current = t;
      sfx.slide(c / r.maxLen);
    }
  };

  const project = (e: ReactPointerEvent) => {
    const m = svgRef.current?.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return (p.x - r.px) * cos + (p.y - r.py) * sin;
  };

  const onDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (phaseRef.current !== "ask") return;
    const v = project(e);
    if (v === null) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic or already released pointer */
    }
    dragging.current = e.pointerId;
    if (!started) setStarted(true);
    setTo(v);
  };
  const onMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (dragging.current !== e.pointerId) return;
    const v = project(e);
    if (v !== null) setTo(v);
  };
  const onUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (dragging.current === e.pointerId) dragging.current = null;
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phaseRef.current === "ask") {
        const step = e.shiftKey ? 2 : 0.4;
        if (e.key === "ArrowRight" || e.key === "ArrowUp") {
          setStarted(true);
          setTo(lenRef.current + step);
        }
        if (e.key === "ArrowLeft" || e.key === "ArrowDown") setTo(lenRef.current - step);
        if (e.key === "Enter" && lenRef.current > 1) lock();
      } else if (e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase === "reveal" ? draws[index] : undefined;
  const goal = target(r);
  const shown = res ? res.drawn : len;
  const refHidden = r.hides && started && !res;
  const ex = r.px + cos * shown;
  const ey = r.py + sin * shown;
  const gx = r.px + cos * goal;
  const gy = r.py + sin * goal;
  const railX = r.px + cos * r.maxLen;
  const railY = r.py + sin * r.maxLen;
  // The reference copy that flies onto your rail on reveal.
  const refA = Math.atan2(r.by - r.ay, r.bx - r.ax);
  let toA = r.dir;
  while (toA - refA > Math.PI) toA -= Math.PI * 2;
  while (refA - toA > Math.PI) toA += Math.PI * 2;
  const fly = {
    ["--fx" as string]: `${(r.ax + r.bx) / 2}px`,
    ["--fy" as string]: `${(r.ay + r.by) / 2}px`,
    ["--fa" as string]: `${deg(refA)}deg`,
    ["--tx" as string]: `${r.px + (cos * goal) / 2}px`,
    ["--ty" as string]: `${r.py + (sin * goal) / 2}px`,
    ["--ts" as string]: `${r.mult}`,
    ["--ta" as string]: `${deg(toA)}deg`,
  };

  let prompt: ReactNode;
  if (res)
    prompt =
      res.points > 0 ? (
        <PointsLine points={res.points} parts={judgedParts(res)} multiplier={res.multiplier} />
      ) : (
        <PointsLine points={0} parts={[]} multiplier={1} missText={res.drawn < 1 ? "Time's up · +0" : "+0 · way off"} />
      );
  else
    prompt = (
      <span>
        Draw it <span className={ui.target}>{r.multLabel}</span>
      </span>
    );

  return (
    <div className={ui.game}>
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={sumPoints(draws)} timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null} />
      <div className={`${ui.stage} ${s.stage}`} data-testid="yardstick-stage" data-phase={phase} data-target={goal.toFixed(3)} data-tier={res?.tier}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className={s.svg}
          key={index}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          data-testid="yardstick-board"
          data-px={r.px}
          data-py={r.py}
          data-dir={r.dir}
        >
          {/* Reference */}
          <g className={s.ref} data-hidden={refHidden || undefined}>
            <line x1={r.ax} y1={r.ay} x2={r.bx} y2={r.by} className={s.refLine} />
            <circle cx={r.ax} cy={r.ay} r={1.3} className={s.refEnd} />
            <circle cx={r.bx} cy={r.by} r={1.3} className={s.refEnd} />
            <Fins r={r} />
          </g>
          {/* Rail and your line */}
          <line x1={r.px} y1={r.py} x2={railX} y2={railY} className={s.rail} />
          {res && (
            <g className={s.fly} style={fly}>
              <line x1={-r.len / 2} x2={r.len / 2} y1={0} y2={0} />
            </g>
          )}
          <line x1={r.px} y1={r.py} x2={ex} y2={ey} className={s.mine} data-tier={res?.tier} />
          <circle cx={r.px} cy={r.py} r={2.2} className={s.anchor} />
          {(len > 0 || res) && <circle cx={ex} cy={ey} r={res ? 1.8 : 2.6} className={s.handle} data-live={!res || undefined} />}
          {res && (
            <g className={s.goal}>
              <line x1={gx - sin * 4} y1={gy + cos * 4} x2={gx + sin * 4} y2={gy - cos * 4} />
            </g>
          )}
          {!started && !res && (
            <g className={s.cue}>
              <circle cx={r.px + cos * 12} cy={r.py + sin * 12} r={3} />
            </g>
          )}
        </svg>
        {res && <EstimationVerdict tier={res.tier} detail={res.drawn < 1 ? "nothing drawn" : Math.abs(res.signed) < 0.05 ? "dead on" : `${Math.abs(res.signed).toFixed(1)}% too ${res.signed < 0 ? "short" : "long"}`} />}
        {refHidden && <span className={s.gone}>Reference hidden</span>}
      </div>
      <div className={ui.footer}>
        {res ? (
          <button type="button" className={ui.go} onClick={next} autoFocus>
            {index + 1 < ROUNDS ? "Next line" : "See results"} →
          </button>
        ) : (
          <button type="button" className={ui.go} onClick={lock} disabled={len < 1} data-testid="yardstick-lock">
            {len < 1 ? "Drag out from the dot" : "Lock in"}
          </button>
        )}
      </div>
      {!res && <p className={ui.hint}>{r.hides ? "The line hides once you start drawing. " : ""}Drag anywhere to stretch your line along its rail.</p>}
    </div>
  );
}
