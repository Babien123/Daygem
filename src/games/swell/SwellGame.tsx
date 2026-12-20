"use client";

import { type PointerEvent as ReactPointerEvent, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EstimationVerdict } from "@/games/kit/EstimationVerdict";
import { judgedParts } from "@/games/kit/estimationScore";
import { svgPoint, useEstimationRounds } from "@/games/kit/estimation-rounds";
import ui from "@/games/kit/EstimationUi.module.css";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { clampScale, createRounds, type Mark, multipleOf, nudge, placed, type Pt, REF_C, ROUND_MS, ROUNDS, scoreMark, VIEW_H, VIEW_W, YOU_C } from "./logic";
import s from "./Swell.module.css";

type Phase = "ask" | "reveal";

/** How long your shape takes to swell or shrink to the true size on the reveal. */
const MORPH_MS = 850;

const d = (pts: readonly Pt[]) => `M${pts.map(([x, y]) => `${x} ${y}`).join(" L")}Z`;
const fmt = (m: number) => (m >= 9.95 ? m.toFixed(0) : m.toFixed(m < 0.995 ? 2 : 1));

export function SwellGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const flow = useEstimationRounds<Mark>(ROUNDS, onFinish);
  const { index } = flow;
  const r = rounds[index]!;
  const [phase, setPhase] = useState<Phase>("ask");
  const [scale, setScale] = useState(r.startScale);
  const [touched, setTouched] = useState(false);
  const [shown, setShown] = useState(index);
  const [morph, setMorph] = useState(0);
  const phaseRef = useRef<Phase>("ask");
  const scaleRef = useRef(r.startScale);
  const touchedRef = useRef(false);
  const askedAt = useRef(0);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: number; d0: number; s0: number } | null>(null);

  // New round: reset during render, so the old shape never flashes.
  if (shown !== index) {
    setShown(index);
    setScale(r.startScale);
    setTouched(false);
    setMorph(0);
  }

  const setTo = useCallback((v: number) => {
    scaleRef.current = v;
    touchedRef.current = true;
    setScale(v);
    setTouched(true);
  }, []);

  useEffect(() => {
    askedAt.current = performance.now();
  }, []);

  const lock = useCallback(
    (timeUp = false) => {
      if (phaseRef.current !== "ask") return;
      const v = touchedRef.current ? scaleRef.current : null;
      if (timeUp) sfx.timeUp();
      flow.record(scoreMark(r, v, performance.now() - askedAt.current, flow.streak()));
      drag.current = null;
      phaseRef.current = "reveal";
      setPhase("reveal");
      if (v !== null) sfx.place();
    },
    [r, flow],
  );
  const lockRef = useRef(lock);
  lockRef.current = lock;

  useEffect(() => {
    if (phase !== "ask") return;
    const id = window.setTimeout(() => lockRef.current(true), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [phase, index]);

  // The reveal: your shape eases to the true size, leaving a dashed ghost of your guess.
  useEffect(() => {
    if (phase !== "reveal") return;
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      const t = Math.min(1, Math.max(0, now - start) / MORPH_MS);
      setMorph(1 - (1 - t) ** 3);
      if (t < 1) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [phase, index]);

  const next = useCallback(() => {
    if (phaseRef.current !== "reveal") return;
    if (flow.advance()) {
      const nr = rounds[flow.marksRef.current.length]!;
      scaleRef.current = nr.startScale;
      touchedRef.current = false;
      askedAt.current = performance.now();
      phaseRef.current = "ask";
      setPhase("ask");
    }
  }, [flow, rounds]);

  const step = useCallback(
    (dir: number, big = false) => {
      if (phaseRef.current !== "ask") return;
      setTo(nudge(r, scaleRef.current, dir, big));
    },
    [r, setTo],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        if (phaseRef.current === "ask" && touchedRef.current) {
          e.preventDefault();
          lockRef.current();
        } else if (phaseRef.current === "reveal") next();
        return;
      }
      const dir = e.key === "ArrowUp" || e.key === "ArrowRight" || e.key === "+" ? 1 : e.key === "ArrowDown" || e.key === "ArrowLeft" || e.key === "-" ? -1 : 0;
      if (dir && phaseRef.current === "ask") {
        e.preventDefault();
        step(dir, e.shiftKey);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, step]);

  // Drag anywhere: the shape follows your finger's distance from its centre.
  const distOf = (e: ReactPointerEvent) => {
    const p = svgPoint(svgRef.current, e.clientX, e.clientY);
    return p ? Math.hypot(p.x - YOU_C[0], p.y - YOU_C[1]) : null;
  };
  const onDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (phaseRef.current !== "ask" || e.button !== 0) return;
    const dist = distOf(e);
    if (dist === null) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic pointer */
    }
    drag.current = { id: e.pointerId, d0: Math.max(dist, 10), s0: scaleRef.current };
    sfx.select(1);
  };
  const onMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const g = drag.current;
    if (!g || g.id !== e.pointerId || phaseRef.current !== "ask") return;
    const dist = distOf(e);
    if (dist === null) return;
    setTo(clampScale(r, g.s0 * (Math.max(dist, 1) / g.d0)));
  };
  const onUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (drag.current?.id === e.pointerId) drag.current = null;
  };

  const res = phase === "reveal" ? flow.current : undefined;
  const guess = res?.scale ?? null;
  const from = guess ?? r.startScale;
  const shownScale = res ? from + (r.targetScale - from) * morph : scale;
  const ref = placed(r.refKind, r.refRot, r.refScale, REF_C);
  const you = placed(r.youKind, r.youRot, shownScale, YOU_C);
  const ghost = guess !== null ? placed(r.youKind, r.youRot, guess, YOU_C) : null;
  const settled = res && morph >= 1;

  let prompt: ReactNode;
  if (res && settled)
    prompt =
      res.points > 0 ? (
        <PointsLine points={res.points} parts={judgedParts(res)} multiplier={res.multiplier} />
      ) : (
        <PointsLine points={0} parts={[]} multiplier={1} missText={res.scale === null ? "Time's up · +0" : "+0 · way off"} />
      );
  else if (res) prompt = <span className={s.wait}>Measuring…</span>;
  else
    prompt = (
      <span>
        Make yours <span className={ui.target}>{r.factor === 1 ? "the same" : r.label}</span> {r.factor === 1 ? "area" : "the area"}
      </span>
    );

  const verdict = res
    ? res.scale === null
      ? "no answer"
      : Math.abs(res.pct) < 0.5
        ? "dead on"
        : `${Math.abs(res.pct).toFixed(0)}% too ${res.pct > 0 ? "big" : "small"}`
    : "";

  return (
    <div className={ui.game} data-testid="swell">
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={flow.score} timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null} />
      <div
        className={`${ui.stage} ${s.stage}`}
        data-tier={settled ? res.tier : undefined}
        data-testid="swell-stage"
        data-phase={phase}
        data-scale={r3(scale)}
        data-target={r.targetScale}
        data-min={r.minScale}
        data-max={r.maxScale}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className={s.svg}
          key={index}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          data-testid="swell-board"
        >
          <line x1={52} y1={8} x2={52} y2={VIEW_H - 8} className={s.divider} />
          <path d={d(ref)} className={s.ref} data-kind={r.refKind} />
          <text x={REF_C[0]} y={VIEW_H - 4} className={s.tag}>
            1×
          </text>
          {ghost && settled && <path d={d(ghost)} className={s.ghost} />}
          <path d={d(you)} className={s.you} data-kind={r.youKind} data-reveal={res ? "" : undefined} data-tier={settled ? res.tier : undefined} />
          {phase === "ask" && <circle cx={YOU_C[0]} cy={YOU_C[1]} r={0.9} className={s.pin} />}
          <text x={YOU_C[0]} y={VIEW_H - 4} className={`${s.tag} ${s.tagYou}`}>
            {res ? `${fmt(multipleOf(r, shownScale))}×` : touched ? "yours" : "drag to resize"}
          </text>
        </svg>
        {settled && <EstimationVerdict tier={res.tier} detail={verdict} place="top" />}
      </div>
      <div className={ui.footer}>
        {phase === "ask" ? (
          <>
            <button type="button" className={s.nudge} onClick={() => step(-1)} aria-label="Smaller" data-testid="swell-smaller">
              −
            </button>
            <button type="button" className={ui.go} onClick={() => lock()} disabled={!touched} data-testid="swell-lock">
              Lock it in
            </button>
            <button type="button" className={s.nudge} onClick={() => step(1)} aria-label="Bigger" data-testid="swell-bigger">
              +
            </button>
          </>
        ) : settled ? (
          <>
            <div className={ui.compare}>
              <div>
                <span className={ui.compareNum} data-you>
                  {res.scale === null ? "–" : `${fmt(multipleOf(r, res.scale))}×`}
                </span>
                <span className={s.cap}>yours</span>
              </div>
              <div>
                <span className={ui.compareNum} data-real>
                  {fmt(r.factor)}×
                </span>
                <span className={s.cap}>target</span>
              </div>
            </div>
            <button type="button" className={ui.go} onClick={next} ref={focusNoScroll} data-testid="swell-next">
              {index + 1 < ROUNDS ? "Next shape" : "See results"} →
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}

const r3 = (v: number) => Math.round(v * 1000) / 1000;
