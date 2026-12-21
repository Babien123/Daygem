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
import { createRounds, type Mark, ROUND_MS, ROUNDS, rings, scoreMark, VIEW_H, VIEW_W, type Win } from "./logic";
import s from "./Ripple.module.css";

type Phase = "ask" | "reveal";

function Shape({ w, className }: { w: Win; className?: string }) {
  return w.kind === "circle" ? <circle cx={w.cx} cy={w.cy} r={w.r} className={className} /> : <rect x={w.x} y={w.y} width={w.w} height={w.h} rx={Math.min(4, w.w / 3, w.h / 3)} className={className} />;
}

/** Soft patches of fog, fixed per game so the mist doesn't jump between rounds. */
const FOG: readonly [number, number, number][] = [
  [18, 20, 30], [70, 14, 34], [108, 40, 28], [40, 62, 36], [92, 84, 32], [10, 90, 26], [62, 98, 24],
];

export function RippleGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const flow = useEstimationRounds<Mark>(ROUNDS, onFinish);
  const { index } = flow;
  const [phase, setPhase] = useState<Phase>("ask");
  const [t, setT] = useState(0);
  const [held, setHeld] = useState<[number, number] | null>(null);
  const phaseRef = useRef<Phase>("ask");
  const askedAt = useRef(0);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef<number | null>(null);
  const gid = useId().replace(/:/g, "");
  const r = rounds[index]!;

  // Rings keep coming, in both phases. Time-based. The stone falls a moment after the round starts.
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    askedAt.current = start;
    sfx.whoosh();
    const loop = (now: number) => {
      setT(Math.max(0, now - start) / 1000 - 0.35);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [index]);

  const lock = useCallback(
    (at: [number, number] | null) => {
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
      phaseRef.current = "ask";
      setPhase("ask");
      setHeld(null);
      setT(0);
    }
  }, [flow]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && phaseRef.current === "reveal") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next]);

  const pick = (e: ReactPointerEvent): [number, number] | null => {
    const p = svgPoint(svgRef.current, e.clientX, e.clientY);
    return p ? [Math.max(0, Math.min(VIEW_W, p.x)), Math.max(0, Math.min(VIEW_H, p.y))] : null;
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
  const live = rings(t);

  const prompt: ReactNode = res ? (
    res.points > 0 ? (
      <PointsLine points={res.points} parts={judgedParts(res)} multiplier={res.multiplier} />
    ) : (
      <PointsLine points={0} parts={[]} multiplier={1} missText={res.at === null ? "Time's up · +0" : "+0 · way off"} />
    )
  ) : (
    <span>
      Where did the <span className={ui.target}>stone</span> fall?
    </span>
  );

  return (
    <div className={ui.game} data-testid="ripple">
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={flow.score} timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null} />
      <div className={`${ui.stage} ${s.stage}`} data-tier={res?.tier} data-testid="ripple-stage" data-phase={phase} data-x={r.x} data-y={r.y}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className={s.svg}
          key={index}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          data-testid="ripple-board"
        >
          <defs>
            <radialGradient id={`w${gid}`} cx="0.5" cy="0.45" r="0.75">
              <stop offset="0" stopColor="#1a2026" />
              <stop offset="1" stopColor="#0d1013" />
            </radialGradient>
            <radialGradient id={`f${gid}`}>
              <stop offset="0" stopColor="#4a4652" stopOpacity="0.55" />
              <stop offset="1" stopColor="#4a4652" stopOpacity="0" />
            </radialGradient>
            <clipPath id={`c${gid}`}>
              {r.windows.map((w, k) => (
                <Shape key={k} w={w} />
              ))}
            </clipPath>
            <mask id={`m${gid}`}>
              <rect x={-5} y={-5} width={VIEW_W + 10} height={VIEW_H + 10} fill="#fff" />
              {r.windows.map((w, k) => (
                <Shape key={k} w={w} className={s.hole} />
              ))}
            </mask>
          </defs>
          <rect x={-5} y={-5} width={VIEW_W + 10} height={VIEW_H + 10} fill={`url(#w${gid})`} />
          <g clipPath={res ? undefined : `url(#c${gid})`}>
            {live.map(({ r: rad, age }, k) => (
              <g key={k} style={{ opacity: Math.max(0, 1 - age) }}>
                <circle cx={r.x} cy={r.y} r={rad} className={s.crest} />
                {rad > 2.5 && <circle cx={r.x} cy={r.y} r={rad - 1.8} className={s.trough} />}
              </g>
            ))}
          </g>
          <g mask={`url(#m${gid})`} className={s.mist} data-clear={res ? "" : undefined}>
            <rect x={-5} y={-5} width={VIEW_W + 10} height={VIEW_H + 10} className={s.mistBase} />
            {FOG.map(([x, y, rr], k) => (
              <circle key={k} cx={x} cy={y} r={rr} fill={`url(#f${gid})`} className={s.fog} style={{ animationDelay: `${-k * 1.7}s` }} />
            ))}
          </g>
          {r.windows.map((w, k) => (
            <Shape key={k} w={w} className={s.rim} />
          ))}
          {res && (
            <g className={s.truth}>
              {res.at && <line x1={res.at[0]} y1={res.at[1]} x2={r.x} y2={r.y} className={s.gap} data-tier={res.tier} />}
              <circle cx={r.x} cy={r.y} r={2.4} className={s.stone} />
              <circle cx={r.x} cy={r.y} r={6} className={s.splash} />
            </g>
          )}
          {mark && (
            <g className={s.mark}>
              {!res && <circle cx={mark[0]} cy={mark[1]} r={7} className={s.halo} />}
              <path d={`M${mark[0] - 2.4} ${mark[1] - 2.4} L${mark[0] + 2.4} ${mark[1] + 2.4} M${mark[0] + 2.4} ${mark[1] - 2.4} L${mark[0] - 2.4} ${mark[1] + 2.4}`} />
            </g>
          )}
        </svg>
        {res && <EstimationVerdict tier={res.tier} detail={res.at === null ? "no mark" : res.off < 0.5 ? "dead on" : `${res.off.toFixed(1)} m off`} />}
        {!res && index === 0 && <span className={s.note}>Rings spread out from the stone</span>}
      </div>
      <div className={ui.footer}>
        {res ? (
          <button type="button" className={ui.go} onClick={next} ref={focusNoScroll} data-testid="ripple-next">
            {index + 1 < ROUNDS ? "Next stone" : "See results"} →
          </button>
        ) : (
          <p className={ui.hint}>Watch the rings in the clear patches · press, slide, let go</p>
        )}
      </div>
    </div>
  );
}
