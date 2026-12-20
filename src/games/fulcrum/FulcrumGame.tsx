"use client";

import { type PointerEvent as ReactPointerEvent, type ReactNode, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { EstimationVerdict } from "@/games/kit/EstimationVerdict";
import { judgedParts } from "@/games/kit/estimationScore";
import { svgPoint, useEstimationRounds } from "@/games/kit/estimation-rounds";
import ui from "@/games/kit/EstimationUi.module.css";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { BAR_X0, BAR_X1, BAR_Y, barTilt, createRounds, hang, type Mark, type Pt, ROUND_MS, ROUNDS, scoreMark, VIEW_H, VIEW_W } from "./logic";
import s from "./Fulcrum.module.css";

type Phase = "ask" | "reveal";

const d = (pts: readonly Pt[]) => `M${pts.map(([x, y]) => `${x} ${y}`).join(" L")}Z`;
const clampBar = (x: number) => Math.max(BAR_X0, Math.min(BAR_X1, x));

function Pivot({ x, className }: { x: number; className?: string }) {
  return <path d={`M${x} ${BAR_Y + 1.2} L${x - 5} ${BAR_Y + 10} L${x + 5} ${BAR_Y + 10}Z`} className={className} />;
}

export function FulcrumGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const flow = useEstimationRounds<Mark>(ROUNDS, onFinish);
  const { index } = flow;
  const [phase, setPhase] = useState<Phase>("ask");
  const [held, setHeld] = useState<Pt | null>(null);
  const phaseRef = useRef<Phase>("ask");
  const askedAt = useRef(0);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef<number | null>(null);
  const gid = useId().replace(/:/g, "");
  const r = rounds[index]!;

  useEffect(() => {
    askedAt.current = performance.now();
  }, []);

  const lock = useCallback(
    (at: Pt | null) => {
      if (phaseRef.current !== "ask") return;
      flow.record(scoreMark(r, at, performance.now() - askedAt.current, flow.streak()));
      phaseRef.current = "reveal";
      setPhase("reveal");
      dragging.current = null;
      if (at) sfx.place();
    },
    [r, flow],
  );
  const lockRef = useRef(lock);
  lockRef.current = lock;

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
    if (flow.advance()) {
      askedAt.current = performance.now();
      phaseRef.current = "ask";
      setPhase("ask");
      setHeld(null);
    }
  }, [flow]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && phaseRef.current === "reveal") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next]);

  const pick = (e: ReactPointerEvent): Pt | null => {
    const p = svgPoint(svgRef.current, e.clientX, e.clientY);
    if (!p) return null;
    return r.type === "bar" ? [clampBar(p.x), BAR_Y] : [Math.max(0, Math.min(VIEW_W, p.x)), Math.max(0, Math.min(VIEW_H, p.y))];
  };
  const onDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (phaseRef.current !== "ask" || e.button !== 0) return;
    const p = pick(e);
    if (!p) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic pointer */
    }
    dragging.current = e.pointerId;
    setHeld(p);
    sfx.select(1);
  };
  const onMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (dragging.current !== e.pointerId || phaseRef.current !== "ask") return;
    const p = pick(e);
    if (p) setHeld(p);
  };
  const onUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (dragging.current !== e.pointerId) return;
    dragging.current = null;
    lock(pick(e) ?? held);
  };

  const res = phase === "reveal" ? flow.current : undefined;
  const mark = res ? res.at : held;

  let board: ReactNode;
  if (r.type === "bar") {
    const pivot = res?.at ? res.at[0] : null;
    const tilt = pivot !== null ? barTilt(r.balance, pivot) : 0;
    board = (
      <>
        <line x1={4} x2={VIEW_W - 4} y1={BAR_Y + 10} y2={BAR_Y + 10} className={s.ground} />
        <g
          className={s.bar}
          data-swing={res ? "" : undefined}
          style={pivot !== null ? { transformOrigin: `${pivot}px ${BAR_Y}px`, ["--deg" as string]: tilt } : undefined}
        >
          <rect x={BAR_X0} y={BAR_Y - 1} width={BAR_X1 - BAR_X0} height={2.2} rx={1.1} className={s.beam} />
          {Array.from({ length: 9 }, (_, k) => (
            <line key={k} x1={BAR_X0 + ((k + 1) * (BAR_X1 - BAR_X0)) / 10} x2={BAR_X0 + ((k + 1) * (BAR_X1 - BAR_X0)) / 10} y1={BAR_Y - 0.4} y2={BAR_Y + 0.8} className={s.notch} />
          ))}
          {r.discs.map((c, k) => (
            <g key={k}>
              <circle cx={c.x} cy={BAR_Y - 1 - c.r} r={c.r} fill={`url(#g${gid})`} className={s.disc} />
              <circle cx={c.x} cy={BAR_Y - 1 - c.r} r={c.r * 0.38} className={s.discCore} />
            </g>
          ))}
        </g>
        {res && (
          <g className={s.truthBar}>
            <Pivot x={r.balance} className={s.truthPivot} />
            <line x1={r.balance} x2={r.balance} y1={BAR_Y - 30} y2={BAR_Y + 12} className={s.plumbBar} />
          </g>
        )}
        {mark && <Pivot x={mark[0]} className={s.pivot} />}
      </>
    );
  } else {
    const h = res?.at ? hang(r.poly, r.centroid, res.at[0], res.at[1]) : null;
    board = (
      <>
        <g
          className={s.shapeWrap}
          data-swing={h ? "" : undefined}
          style={
            h && res?.at
              ? { transformOrigin: `${res.at[0]}px ${res.at[1]}px`, ["--deg" as string]: h.deg, ["--s" as string]: h.scale, ["--tx" as string]: h.tx, ["--ty" as string]: h.ty }
              : undefined
          }
        >
          <path d={d(r.poly)} className={s.shapeGlow} />
          <path d={d(r.poly)} fill={`url(#f${gid})`} className={s.shape} />
          {res && (
            <>
              {res.at && <line x1={res.at[0]} y1={res.at[1]} x2={r.centroid[0]} y2={r.centroid[1]} className={s.plumb} />}
              <circle cx={r.centroid[0]} cy={r.centroid[1]} r={2.2} className={s.truth} />
              <circle cx={r.centroid[0]} cy={r.centroid[1]} r={5} className={s.truthRing} />
            </>
          )}
          {mark && (
            <g className={s.pin} data-held={!res ? "" : undefined}>
              {!res && <circle cx={mark[0]} cy={mark[1]} r={7} className={s.halo} />}
              <circle cx={mark[0]} cy={mark[1]} r={1.9} />
            </g>
          )}
        </g>
        {res?.at && h && (
          <line x1={res.at[0] + h.tx} x2={res.at[0] + h.tx} y1={-2} y2={res.at[1] + h.ty} className={s.string} />
        )}
      </>
    );
  }

  const prompt = res ? (
    res.points > 0 ? (
      <PointsLine points={res.points} parts={judgedParts(res)} multiplier={res.multiplier} />
    ) : (
      <PointsLine points={0} parts={[]} multiplier={1} missText={res.at === null ? "Time's up · +0" : "+0 · way off"} />
    )
  ) : r.type === "bar" ? (
    <span>
      Where does the bar <span className={ui.target}>balance</span>?
    </span>
  ) : (
    <span>
      Tap its <span className={ui.target}>balance point</span>
    </span>
  );

  const detail = !res ? "" : res.at === null ? "no mark" : r.type === "bar" ? (Math.abs(res.off) < 0.05 ? "dead on" : `${Math.abs(res.off).toFixed(1)}% ${res.off < 0 ? "left" : "right"}`) : `${res.off.toFixed(1)}% off`;

  return (
    <div className={ui.game} data-testid="fulcrum">
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={flow.score} timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null} />
      <div
        className={`${ui.stage} ${s.stage}`}
        data-tier={res?.tier}
        data-testid="fulcrum-stage"
        data-phase={phase}
        data-type={r.type}
        data-tx={r.type === "bar" ? r.balance : r.centroid[0]}
        data-ty={r.type === "bar" ? BAR_Y : r.centroid[1]}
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
          data-testid="fulcrum-board"
        >
          <defs>
            <radialGradient id={`g${gid}`} cx="0.35" cy="0.3" r="0.8">
              <stop offset="0" stopColor="#fff3cf" />
              <stop offset="0.45" stopColor="#e8b765" />
              <stop offset="1" stopColor="#8a5a22" />
            </radialGradient>
            <linearGradient id={`f${gid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#3a3346" />
              <stop offset="1" stopColor="#25212d" />
            </linearGradient>
          </defs>
          {board}
        </svg>
        {res && <EstimationVerdict tier={res.tier} detail={detail} place={r.type === "bar" ? "top" : "bottom"} />}
        {r.type === "bar" && !res && <span className={s.note}>Bigger disc, more weight · the bar weighs nothing</span>}
        {r.type === "shape" && !res && index === 1 && <span className={s.note}>It hangs from your pin. Make it hang still.</span>}
      </div>
      <div className={ui.footer}>
        {res ? (
          <button type="button" className={ui.go} onClick={next} ref={focusNoScroll} data-testid="fulcrum-next">
            {index + 1 < ROUNDS ? "Next" : "See results"} →
          </button>
        ) : (
          <p className={ui.hint}>Press, slide to adjust, let go to drop the pin</p>
        )}
      </div>
    </div>
  );
}
