"use client";

import { type PointerEvent as ReactPointerEvent, type ReactNode, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Shades, Solid } from "@/games/kit/estimation-art";
import { Aside, Step } from "@/games/kit/estimation-kit";
import { judgedParts } from "@/games/kit/estimationScore";
import { svgPoint, useEstimationRounds } from "@/games/kit/estimation-rounds";
import ui from "@/games/kit/EstimationUi.module.css";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import k from "@/games/kit/Stage.module.css";
import { useSize } from "@/games/kit/useSize";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { Garden } from "./Garden";
import { clampScale, createRounds, type Mark, multipleOf, nudge, placed, type Pt, REF_C, ROUND_MS, ROUNDS, scoreMark, unitShape, VIEW_H, VIEW_W, YOU_C } from "./logic";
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
  /** The board in its own units, also when it stands on end. */
  const planRef = useRef<SVGGElement>(null);
  const [boardRef, board] = useSize();
  const id = useId().replace(/:/g, "");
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
    const p = svgPoint(planRef.current, e.clientX, e.clientY);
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
  // On a board taller than wide the two stand over each other instead of side by side, and both can be bigger.
  const tall = board.h > board.w;
  const at = ([x, y]: Pt): Pt => (tall ? [y, x] : [x, y]);
  const refC = at(REF_C);
  const youC = at(YOU_C);
  const ref = placed(r.refKind, r.refRot, r.refScale, refC);
  const you = placed(r.youKind, r.youRot, shownScale, youC);
  const ghost = guess !== null ? placed(r.youKind, r.youRot, guess, youC) : null;
  // How far out its corners are, for the arrows round it.
  const reach = Math.max(...unitShape(r.youKind, r.youRot).map(([x, y]) => Math.hypot(x, y))) * scale + 3;
  const settled = res && morph >= 1;

  let prompt: ReactNode;
  if (res && settled)
    prompt =
      res.points > 0 ? (
        <PointsLine points={res.points} parts={judgedParts(res)} multiplier={res.multiplier} />
      ) : (
        <PointsLine points={0} parts={[]} multiplier={1} missText={res.scale === null ? "Time's up · +0" : "+0 · way off"} />
      );
  else if (res) prompt = "Measuring…";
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

  const goal = r.factor === 1 ? "The same" : r.label;
  return (
    <div className={ui.game} data-testid="swell">
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={flow.score} timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null} />
      <div className={ui.split}>
        <div
          ref={boardRef}
          className={`${k.stage} ${ui.board} ${s.board}`}
          data-tier={settled ? res.tier : undefined}
          data-testid="swell-stage"
          data-phase={phase}
          data-scale={r3(scale)}
          data-target={r.targetScale}
          data-min={r.minScale}
          data-max={r.maxScale}
        >
          <Garden />
          {settled && res.tier === "perfect" && <span className={ui.flash} />}
          <svg
            viewBox={tall ? `0 0 ${VIEW_H} ${VIEW_W}` : `0 0 ${VIEW_W} ${VIEW_H}`}
            className={ui.svg}
            data-press
            key={index}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            <Shades id={id} hues={["ivory", "gold"]} />
            <g ref={planRef} data-testid="swell-board" transform={tall ? "matrix(0 1 1 0 0 0)" : undefined}>
              <rect width={VIEW_W} height={VIEW_H} fill="none" />
            </g>
            <path d={d(ref)} className={s.shade} transform="translate(1 2.2)" />
            <Solid id={id} hue="ivory" d={d(ref)} className={s.shape} />
            <text x={refC[0]} y={refC[1]} fontSize={r.refScale * 0.34} className={s.refText}>
              1×
            </text>
            {phase === "ask" && !touched && (
              <g className={s.arrows}>
                {[45, 135, 225, 315].map((a) => (
                  <path key={a} d="M0 0 l5.5 0 M5.5 0 l-2.6 -2.4 M5.5 0 l-2.6 2.4" transform={`translate(${youC[0]} ${youC[1]}) rotate(${a}) translate(${reach} 0)`} />
                ))}
              </g>
            )}
            <path d={d(you)} className={s.shade} transform="translate(1 2.2)" />
            <Solid id={id} hue="gold" d={d(you)} className={s.shape} />
            {ghost && settled && <path d={d(ghost)} className={s.ghost} />}
            <text x={youC[0]} y={youC[1]} fontSize={Math.max(5, shownScale * 0.34)} className={s.youText}>
              {res ? `${fmt(multipleOf(r, shownScale))}×` : "?×"}
            </text>
          </svg>
        </div>
        <Aside
          goal={
            <>
              <b data-words={r.factor === 1 || undefined}>{goal}</b>
              {r.factor === 1 ? "area as the white shape" : "the area of the white shape"}
            </>
          }
          action={
            res ? undefined : (
              <div className={s.set}>
                <Step dir={-1} label="Smaller" onStep={() => step(-1)} testId="swell-smaller" />
                <button type="button" className={k.next} onClick={() => lock()} disabled={!touched} data-testid="swell-lock">
                  {touched ? "Lock it in" : "Drag to resize"}
                </button>
                <Step dir={1} label="Bigger" onStep={() => step(1)} testId="swell-bigger" />
              </div>
            )
          }
          result={settled ? { tier: res.tier, detail: verdict } : null}
          next={settled ? { text: index + 1 < ROUNDS ? "Next shape" : "See results", onClick: next, testId: "swell-next" } : null}
        />
      </div>
    </div>
  );
}

const r3 = (v: number) => Math.round(v * 1000) / 1000;
