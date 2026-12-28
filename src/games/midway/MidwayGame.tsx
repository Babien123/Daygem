"use client";

import { type PointerEvent as ReactPointerEvent, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Ball, Shades, Tube } from "@/games/kit/estimation-art";
import { Aside } from "@/games/kit/estimation-kit";
import { judgedParts } from "@/games/kit/estimationScore";
import { svgPoint } from "@/games/kit/estimation-rounds";
import ui from "@/games/kit/EstimationUi.module.css";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { useSize } from "@/games/kit/useSize";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { Fair } from "./Fair";
import { createRounds, lengths, type Mark, nearest, pointAt, type Pt, ROUND_MS, ROUNDS, scoreMark, VIEW_H, VIEW_W } from "./logic";
import s from "./Midway.module.css";

type Phase = "ask" | "reveal";

/** How thick the line is drawn. */
const TUBE = 6.6;

const d = (pts: readonly Pt[]) => `M${pts.map(([x, y]) => `${x} ${y}`).join(" L")}`;

/** The point at share f of the path, and which way the path runs there. */
function along(pts: readonly Pt[], f: number) {
  const [x, y] = pointAt(pts, f);
  const [ax, ay] = pointAt(pts, Math.max(0, f - 0.004));
  const [bx, by] = pointAt(pts, Math.min(1, f + 0.004));
  const len = Math.hypot(bx - ax, by - ay) || 1;
  return { x, y, ux: (bx - ax) / len, uy: (by - ay) / len };
}

/** Where the sign on the right spot goes: out from the line, on the side with the most air. */
function signAt(pts: readonly Pt[], f: number, w: number, h: number) {
  const { x, y, ux, uy } = along(pts, f);
  const spots = [1, -1].map((side) => {
    const sx = Math.max(9, Math.min(w - 9, x - uy * 15 * side));
    const sy = Math.max(9, Math.min(h - 9, y + ux * 15 * side));
    return { x: sx, y: sy, air: Math.min(nearest(pts, sx, sy).dist, Math.hypot(sx - x, sy - y)) };
  });
  return spots[0]!.air >= spots[1]!.air ? spots[0]! : spots[1]!;
}

const FRACTIONS: Record<string, [number, number]> = { "⅓": [1, 3], "⅔": [2, 3], "¼": [1, 4], "¾": [3, 4], "⅕": [1, 5], "⅖": [2, 5], "⅗": [3, 5], "⅜": [3, 8], "⅝": [5, 8] };

/** The share that is asked for. Fractions are set here, because few fonts have good ones. */
function Share({ label }: { label: string }) {
  const f = FRACTIONS[label];
  if (!f) return label;
  return (
    <span className={s.frac} role="img" aria-label={`${f[0]}/${f[1]}`}>
      <i>{f[0]}</i>
      <i>{f[1]}</i>
    </span>
  );
}

export function MidwayGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ask");
  const [marks, setMarks] = useState<Mark[]>([]);
  const [held, setHeld] = useState<number | null>(null);
  const [nudge, setNudge] = useState(0);
  const marksRef = useRef<Mark[]>([]);
  const phaseRef = useRef<Phase>("ask");
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef<number | null>(null);
  const [boardRef, board] = useSize();
  const id = useId().replace(/:/g, "");
  const r = rounds[index]!;
  // On a board taller than wide the line is turned on end, so it can be bigger. Lengths along it stay the same.
  const tall = board.h > board.w;
  const [w, h] = tall ? [VIEW_H, VIEW_W] : [VIEW_W, VIEW_H];
  const pts = useMemo(() => (tall ? r.pts.map(([x, y]): Pt => [y, x]) : r.pts), [r.pts, tall]);
  const total = useMemo(() => lengths(r.pts).at(-1)!, [r.pts]);

  useEffect(() => {
    const t = performance.now();
    gameStart.current = t;
    askedAt.current = t;
  }, []);

  const lock = useCallback(
    (at: number | null) => {
      if (phaseRef.current !== "ask") return;
      const m = scoreMark(r, at, performance.now() - askedAt.current, streakOf(marksRef.current, (x) => x.kept));
      marksRef.current = [...marksRef.current, m];
      setMarks(marksRef.current);
      phaseRef.current = "reveal";
      setPhase("reveal");
      dragging.current = null;
    },
    [r],
  );
  const lockRef = useRef(lock);
  lockRef.current = lock;

  // Round timer; calls the latest lock through a ref.
  useEffect(() => {
    if (phase !== "ask") return;
    const id = window.setTimeout(() => {
      sfx.timeUp();
      lockRef.current(null);
    }, ROUND_MS);
    return () => window.clearTimeout(id);
  }, [phase, index]);

  const next = useCallback(() => {
    if (phaseRef.current !== "reveal") return;
    if (index + 1 < ROUNDS) {
      askedAt.current = performance.now();
      phaseRef.current = "ask";
      setPhase("ask");
      setHeld(null);
      setNudge(0);
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = marksRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  const toView = (e: ReactPointerEvent) => svgPoint(svgRef.current, e.clientX, e.clientY);

  const onDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (phaseRef.current !== "ask") return;
    const p = toView(e);
    if (!p) return;
    const n = nearest(pts, p.x, p.y);
    if (n.dist > 22) {
      setNudge((x) => x + 1);
      return;
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic or already released pointer */
    }
    dragging.current = e.pointerId;
    setHeld(n.frac);
    setNudge(0);
    sfx.select(1);
  };
  const onMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (dragging.current !== e.pointerId || phaseRef.current !== "ask") return;
    const p = toView(e);
    if (p) setHeld(nearest(pts, p.x, p.y).frac);
  };
  const onUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (dragging.current !== e.pointerId) return;
    dragging.current = null;
    const p = toView(e);
    lock(p ? nearest(pts, p.x, p.y).frac : held);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && phaseRef.current === "reveal") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next]);

  const res = phase === "reveal" ? marks[index] : undefined;
  const line = useMemo(() => d(pts), [pts]);
  const start = pts[0]!;
  const end = pts[pts.length - 1]!;
  const truth = along(pts, r.frac);
  const sign = signAt(pts, r.frac, w, h);
  const youAt = res ? res.at : held;
  const you = youAt !== null ? pointAt(pts, youAt) : null;
  const lo = res?.at != null ? Math.min(res.at, r.frac) : 0;
  const hi = res?.at != null ? Math.max(res.at, r.frac) : 0;
  const youHue = !res ? "gold" : res.tier === "off" ? "gold" : res.tier === "miss" ? "ruby" : "green";

  const prompt = res ? (
    res.points > 0 ? (
      <PointsLine points={res.points} parts={judgedParts(res)} multiplier={res.multiplier} />
    ) : (
      <PointsLine points={0} parts={[]} multiplier={1} missText={res.at === null ? "Time's up · +0" : "+0 · way off"} />
    )
  ) : (
    <span>
      Tap{" "}
      <span className={ui.target}>
        <Share label={r.label} />
      </span>{" "}
      of the way along
    </span>
  );

  return (
    <div className={ui.game}>
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={sumPoints(marks)} timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null} />
      <div className={ui.split}>
        <div ref={boardRef} className={`${k.stage} ${ui.board} ${s.board}`} data-tier={res?.tier} data-testid="midway-stage" data-phase={phase} data-frac={r.frac} data-kind={r.kind}>
          <Fair />
          {res?.tier === "perfect" && <span className={ui.flash} />}
          <svg
            ref={svgRef}
            viewBox={`0 0 ${w} ${h}`}
            className={ui.svg}
            data-press={!res || undefined}
            key={index}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            data-testid="midway-board"
          >
            <Shades id={id} hues={["ivory", "gold", "ruby", "green"]} />
            <g className={s.line}>
              <path d={line} className={s.shade} strokeWidth={TUBE} transform="translate(0.9 2.2)" />
              <Tube hue="ivory" d={line} width={TUBE} />
            </g>
            {/* Which way it runs: arrowheads that light up one after the other, away from the start. */}
            {!res && held === null && (
              <g className={s.way}>
                {[10.5, 14.5, 18.5].map((at, i) => {
                  const p = along(pts, at / total);
                  return <path key={at} d="M-1 -1.7 L0.9 0 L-1 1.7" transform={`translate(${p.x} ${p.y}) rotate(${(Math.atan2(p.uy, p.ux) * 180) / Math.PI})`} style={{ animationDelay: `${i * 160}ms` }} />;
                })}
              </g>
            )}
            {!res && held !== null && <Tube hue="gold" d={line} width={TUBE} upTo={held} />}
            {res && (
              <>
                <Tube hue="gold" d={line} width={TUBE} upTo={r.frac} className={s.measure} />
                {res.at !== null && hi - lo > 0.004 && <path d={line} className={s.gap} data-tier={res.tier} strokeWidth={TUBE * 0.5} pathLength={1} strokeDasharray={`0 ${lo} ${hi - lo} 2`} />}
                {Array.from({ length: 9 }, (_, i) => {
                  const p = along(pts, (i + 1) / 10);
                  const half = i === 4 ? 2.7 : 1.7;
                  return <line key={i} x1={p.x - p.uy * half} y1={p.y + p.ux * half} x2={p.x + p.uy * half} y2={p.y - p.ux * half} className={s.tenth} style={{ animationDelay: `${200 + i * 45}ms` }} />;
                })}
              </>
            )}
            {r.kind !== "loop" && (
              <>
                <circle cx={end[0]} cy={end[1]} r={5} className={s.endRim} />
                <circle cx={end[0]} cy={end[1]} r={2.5} className={s.endHole} />
              </>
            )}
            <circle cx={start[0]} cy={start[1]} r={6.2} className={s.rim} />
            <Ball id={id} hue="gold" x={start[0]} y={start[1]} r={5.2} />
            {res && (
              <g className={s.truth}>
                <line x1={truth.x} y1={truth.y} x2={sign.x} y2={sign.y} />
                <circle cx={truth.x} cy={truth.y} r={2.2} />
                <circle cx={sign.x} cy={sign.y} r={7.8} />
                <text x={sign.x} y={sign.y} data-long={!FRACTIONS[r.label] || undefined}>
                  {FRACTIONS[r.label]?.join("/") ?? r.label}
                </text>
              </g>
            )}
            {you && (
              <g transform={`translate(${you[0]} ${you[1]})`}>
                {!res && <circle r={8.6} className={s.halo} />}
                <g className={res ? s.set : s.grab}>
                  <circle r={4.9} fill="#fff" />
                  <Ball id={id} hue={youHue} r={3.9} />
                </g>
              </g>
            )}
          </svg>
          {!res && nudge > 0 && (
            <span key={nudge} className={ui.note}>
              Tap on the line
            </span>
          )}
        </div>
        <Aside
          goal={
            <>
              <b>
                <Share label={r.label} />
              </b>
              of the way along
            </>
          }
          hint="From the gold ball. Hold and slide, let go to lock in."
          result={
            res
              ? { tier: res.tier, detail: res.at === null ? "no mark" : Math.abs(res.signed) < 0.05 ? "dead on" : `${Math.abs(res.signed).toFixed(1)}% ${res.signed < 0 ? "short" : "long"}` }
              : null
          }
          next={res ? { text: index + 1 < ROUNDS ? "Next line" : "See results", onClick: next } : null}
        />
      </div>
    </div>
  );
}
