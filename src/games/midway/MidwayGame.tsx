"use client";

import { type PointerEvent as ReactPointerEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EstimationVerdict } from "@/games/kit/EstimationVerdict";
import { judgedParts } from "@/games/kit/estimationScore";
import ui from "@/games/kit/EstimationUi.module.css";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createRounds, lengths, type Mark, nearest, pointAt, type Pt, ROUND_MS, ROUNDS, scoreMark, VIEW_H, VIEW_W } from "./logic";
import s from "./Midway.module.css";

type Phase = "ask" | "reveal";

const d = (pts: readonly Pt[]) => `M${pts.map(([x, y]) => `${x} ${y}`).join(" L")}`;

/** A short tick across the path at share f. */
function tick(pts: readonly Pt[], f: number, half: number) {
  const [x, y] = pointAt(pts, f);
  const [ax, ay] = pointAt(pts, Math.max(0, f - 0.004));
  const [bx, by] = pointAt(pts, Math.min(1, f + 0.004));
  const len = Math.hypot(bx - ax, by - ay) || 1;
  const nx = -(by - ay) / len;
  const ny = (bx - ax) / len;
  return { x, y, x1: x - nx * half, y1: y - ny * half, x2: x + nx * half, y2: y + ny * half };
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
  const r = rounds[index]!;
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
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = marksRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  const toView = (e: ReactPointerEvent) => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };

  const onDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (phaseRef.current !== "ask") return;
    const p = toView(e);
    if (!p) return;
    const n = nearest(r.pts, p.x, p.y);
    if (n.dist > 22) {
      setNudge((k) => k + 1);
      return;
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic or already released pointer */
    }
    dragging.current = e.pointerId;
    setHeld(n.frac);
    sfx.select(1);
  };
  const onMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (dragging.current !== e.pointerId || phaseRef.current !== "ask") return;
    const p = toView(e);
    if (p) setHeld(nearest(r.pts, p.x, p.y).frac);
  };
  const onUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (dragging.current !== e.pointerId) return;
    dragging.current = null;
    const p = toView(e);
    lock(p ? nearest(r.pts, p.x, p.y).frac : held);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && phaseRef.current === "reveal") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next]);

  const res = phase === "reveal" ? marks[index] : undefined;
  const start = r.pts[0]!;
  const end = r.pts[r.pts.length - 1]!;
  const dir = pointAt(r.pts, Math.min(0.06, 7 / total));
  const ang = (Math.atan2(dir[1] - start[1], dir[0] - start[0]) * 180) / Math.PI;
  const truth = tick(r.pts, r.frac, 6);
  const you = res?.at != null ? tick(r.pts, res.at, 5) : held !== null ? tick(r.pts, held, 5) : null;
  const lo = res?.at != null ? Math.min(res.at, r.frac) : 0;
  const hi = res?.at != null ? Math.max(res.at, r.frac) : 0;

  const prompt = res ? (
    res.points > 0 ? (
      <PointsLine points={res.points} parts={judgedParts(res)} multiplier={res.multiplier} />
    ) : (
      <PointsLine points={0} parts={[]} multiplier={1} missText={res.at === null ? "Time's up · +0" : "+0 · way off"} />
    )
  ) : (
    <span>
      Tap <span className={`${ui.target} ${s.frac}`}>{r.label}</span> of the way along
    </span>
  );

  return (
    <div className={ui.game}>
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={sumPoints(marks)} timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null} />
      <div className={`${ui.stage} ${s.stage}`} data-tier={res?.tier} data-testid="midway-stage" data-phase={phase} data-frac={r.frac} data-kind={r.kind}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className={s.svg}
          key={index}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          data-testid="midway-board"
        >
          <path d={d(r.pts)} className={s.glow} />
          <path d={d(r.pts)} className={s.path} pathLength={1} />
          {res && (
            <>
              {Array.from({ length: 9 }, (_, k) => {
                const t = tick(r.pts, (k + 1) / 10, k === 4 ? 2.6 : 1.6);
                return <line key={k} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} className={s.ruler} style={{ animationDelay: `${300 + k * 40}ms` }} />;
              })}
              <path d={d(r.pts)} className={s.measure} pathLength={1} style={{ ["--f" as string]: `${r.frac}` }} strokeDasharray={`${r.frac} 2`} />
              {res.at !== null && <path d={d(r.pts)} className={s.gap} data-tier={res.tier} pathLength={1} strokeDasharray={`0 ${lo} ${hi - lo} 2`} />}
            </>
          )}
          <g transform={`translate(${start[0]} ${start[1]}) rotate(${ang})`} className={s.arrow}>
            <path d="M7 -2.6 L11 0 L7 2.6" />
          </g>
          <circle cx={start[0]} cy={start[1]} r={3.2} className={s.start} />
          {r.kind !== "loop" && <circle cx={end[0]} cy={end[1]} r={2.6} className={s.end} />}
          {res && (
            <g className={s.truth}>
              <line x1={truth.x1} y1={truth.y1} x2={truth.x2} y2={truth.y2} />
              <circle cx={truth.x} cy={truth.y} r={2.2} />
            </g>
          )}
          {you && (
            <g className={s.you} data-held={held !== null && !res ? "" : undefined}>
              {!res && <circle cx={you.x} cy={you.y} r={7} className={s.halo} />}
              <line x1={you.x1} y1={you.y1} x2={you.x2} y2={you.y2} />
              <circle cx={you.x} cy={you.y} r={1.8} />
            </g>
          )}
        </svg>
        {res && <EstimationVerdict tier={res.tier} detail={res.at === null ? "no mark" : Math.abs(res.signed) < 0.05 ? "dead on" : `${Math.abs(res.signed).toFixed(1)}% ${res.signed < 0 ? "short" : "long"}`} />}
        {!res && nudge > 0 && (
          <span key={nudge} className={s.nudge}>
            Tap on the line
          </span>
        )}
      </div>
      <div className={ui.footer}>
        {res ? (
          <button type="button" className={ui.go} onClick={next} autoFocus>
            {index + 1 < ROUNDS ? "Next line" : "See results"} →
          </button>
        ) : (
          <p className={ui.hint}>From the filled dot · hold and slide, let go to lock in</p>
        )}
      </div>
    </div>
  );
}
