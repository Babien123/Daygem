"use client";

import { memo, type PointerEvent as ReactPointerEvent, type ReactNode, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Ball, Shades } from "@/games/kit/estimation-art";
import { Aside } from "@/games/kit/estimation-kit";
import { judgedParts } from "@/games/kit/estimationScore";
import { svgPoint, useEstimationRounds } from "@/games/kit/estimation-rounds";
import ui from "@/games/kit/EstimationUi.module.css";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import k from "@/games/kit/Stage.module.css";
import { useSize } from "@/games/kit/useSize";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { along, createRounds, type Mark, pathLength, type Pt, ROUND_MS, ROUNDS, scoreMark, snapToRail, VIEW_H, VIEW_W, X0, X1, Y0, Y1 } from "./logic";
import s from "./Carom.module.css";

type Phase = "ask" | "roll" | "done";

/** Rolling speed on the reveal, board units per second. */
const ROLL = 120;
const ORD = ["", "1st", "2nd", "3rd"];
/** The ball as it's drawn, and where the felt ends: the middle of the ball turns on X0 and Y0, so its side meets the cushion. */
const BALL = 2.9;
const NOSE = X0 - BALL;
const RAIL = 6.8;
const WOOD = 2.4;

/** The table itself: honey wood with brass corners and sights, green cushions and a felt with a lamp over it. */
const Table = memo(function Table({ id, tall }: { id: string; tall: boolean }) {
  const [w, h] = tall ? [VIEW_H, VIEW_W] : [VIEW_W, VIEW_H];
  const slab = (inset: number) => ({ x: inset, y: inset, width: w - inset * 2, height: h - inset * 2 });
  // Diamonds along the rails, like a real table: seven on the long sides, three on the short ones.
  const sights: Pt[] = [];
  for (let i = 1; i < 8; i++) sights.push([X0 + ((X1 - X0) * i) / 8, (WOOD + RAIL) / 2], [X0 + ((X1 - X0) * i) / 8, VIEW_H - (WOOD + RAIL) / 2]);
  for (let i = 1; i < 4; i++) sights.push([(WOOD + RAIL) / 2, Y0 + ((Y1 - Y0) * i) / 4], [VIEW_W - (WOOD + RAIL) / 2, Y0 + ((Y1 - Y0) * i) / 4]);
  return (
    <>
      <defs>
        <radialGradient id={`${id}-felt`} cx="0.5" cy="0.42" r="0.72">
          <stop offset="0" stopColor="#3ad693" />
          <stop offset="0.55" stopColor="#14a869" />
          <stop offset="1" stopColor="#0a8553" />
        </radialGradient>
        <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.1" stopColor="#c4560f" stopOpacity="0" />
          <stop offset="1" stopColor="#b8480c" stopOpacity="0.8" />
        </linearGradient>
      </defs>
      <rect {...slab(WOOD)} y={WOOD + 4} rx={7} className={s.under} />
      <rect {...slab(WOOD)} y={WOOD + 1.7} rx={7} className={s.side} />
      <rect {...slab(WOOD)} rx={7} className={s.wood} />
      <rect {...slab(WOOD)} rx={7} fill={`url(#${id}-wood)`} />
      <rect {...slab(WOOD + 0.45)} rx={6.6} className={s.lit} />
      {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => (
        <circle key={`${i}${j}`} cx={i ? w - 5.6 : 5.6} cy={j ? h - 5.6 : 5.6} r={1.25} className={s.brass} />
      ))}
      {sights.map(([a, b], i) => {
        const [x, y] = tall ? [b, a] : [a, b];
        return <path key={i} d={`M${x} ${y - 1.25} L${x + 0.95} ${y} L${x} ${y + 1.25} L${x - 0.95} ${y}Z`} className={s.sight} />;
      })}
      {/* The cushions, each side lit its own way. */}
      <path d={`M${RAIL} ${RAIL} H${w - RAIL} L${w - NOSE} ${NOSE} H${NOSE}Z`} fill="#056640" />
      <path d={`M${RAIL} ${RAIL} L${NOSE} ${NOSE} V${h - NOSE} L${RAIL} ${h - RAIL}Z`} fill="#0a7a4d" />
      <path d={`M${w - RAIL} ${RAIL} L${w - NOSE} ${NOSE} V${h - NOSE} L${w - RAIL} ${h - RAIL}Z`} fill="#0c8655" />
      <path d={`M${RAIL} ${h - RAIL} H${w - RAIL} L${w - NOSE} ${h - NOSE} H${NOSE}Z`} fill="#3ecf90" />
      <rect {...slab(NOSE)} fill={`url(#${id}-felt)`} />
      <rect {...slab(NOSE)} className={s.nose} />
    </>
  );
});

export function CaromGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const flow = useEstimationRounds<Mark>(ROUNDS, onFinish);
  const { index } = flow;
  const [phase, setPhase] = useState<Phase>("ask");
  const [dist, setDist] = useState(0);
  const [held, setHeld] = useState<Pt | null>(null);
  const phaseRef = useRef<Phase>("ask");
  const askedAt = useRef(0);
  const tableRef = useRef<SVGGElement>(null);
  const dragging = useRef<number | null>(null);
  const gid = useId().replace(/:/g, "");
  const r = rounds[index]!;
  const total = useMemo(() => pathLength(r.path), [r.path]);
  const [boardRef, { w, h }] = useSize();
  // On a tall board the table stands on end, so it's as big as it can be. P gives where a point on the table is drawn.
  const tall = h > w;
  const P = ([x, y]: Pt): Pt => (tall ? [y, x] : [x, y]);

  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  useEffect(() => {
    askedAt.current = performance.now();
  }, []);

  // The shot plays out after you lock in: time-based, a click on every cushion.
  useEffect(() => {
    if (phase !== "roll") return;
    let raf = 0;
    let legs = 0;
    const start = performance.now();
    sfx.hit(0);
    const loop = (now: number) => {
      const d = (Math.max(0, now - start) / 1000) * ROLL;
      const leg = along(r.path, d).leg;
      while (legs < leg) {
        legs++;
        sfx.tap();
      }
      if (d >= total) {
        setDist(total);
        go("done");
        return;
      }
      setDist(d);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [phase, r.path, total]);

  const lock = useCallback(
    (at: Pt | null) => {
      if (phaseRef.current !== "ask") return;
      flow.record(scoreMark(r, at, performance.now() - askedAt.current, flow.streak()));
      dragging.current = null;
      setDist(0);
      go("roll");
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
    if (phaseRef.current !== "done") return;
    if (flow.advance()) {
      askedAt.current = performance.now();
      setHeld(null);
      setDist(0);
      go("ask");
    }
  }, [flow]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && phaseRef.current === "done") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next]);

  const pick = (e: ReactPointerEvent): Pt | null => {
    const p = svgPoint(tableRef.current, e.clientX, e.clientY);
    return p ? snapToRail(p.x, p.y) : null;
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

  const res = phase !== "ask" ? flow.current : undefined;
  const done = phase === "done";
  const mark = res ? res.at : held;
  const { p: ball, leg } = phase === "ask" ? { p: r.ball, leg: 0 } : along(r.path, dist);
  const end = r.path[r.path.length - 1]!;
  const rolled = phase === "ask" ? [] : [...r.path.slice(0, leg + 1), ball];
  const [bx, by] = P(ball);
  const [ex, ey] = P(end);
  const [startX, startY] = P(r.ball);
  const [aimX, aimY] = P([r.ball[0] + Math.cos(r.angle) * r.aim, r.ball[1] + Math.sin(r.angle) * r.aim]);
  const deg = (Math.atan2(aimY - startY, aimX - startX) * 180) / Math.PI;
  /** The cushions it has touched so far, each with a number on the wood beside it. */
  const touched = phase === "ask" ? [] : r.path.slice(1, done ? undefined : leg + 1);
  const beside = ([x, y]: Pt): Pt => {
    const out = X0 - (WOOD + RAIL) / 2;
    return P([x <= X0 + 0.02 ? X0 - out : x >= X1 - 0.02 ? X1 + out : x, y <= Y0 + 0.02 ? Y0 - out : y >= Y1 - 0.02 ? Y1 + out : y]);
  };

  let prompt: ReactNode;
  if (res && done)
    prompt =
      res.points > 0 ? (
        <PointsLine points={res.points} parts={judgedParts(res)} multiplier={res.multiplier} />
      ) : (
        <PointsLine points={0} parts={[]} multiplier={1} missText={res.at === null ? "Time's up · +0" : "+0 · way off"} />
      );
  else if (res) prompt = <span>Rolling…</span>;
  else
    prompt = (
      <span>
        Where does it hit the <span className={ui.target}>{ORD[r.cushion]}</span> cushion?
      </span>
    );
  const first = r.cushion === 1 ? "Straight to the cushion" : `${r.cushion - 1} bounce${r.cushion > 2 ? "s" : ""} first`;

  return (
    <div className={ui.game} data-testid="carom">
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={flow.score} timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null} />
      <div className={`${ui.split} ${s.split}`}>
        <div
          ref={boardRef}
          className={`${k.stage} ${ui.board}`}
          data-tier={res && done ? res.tier : undefined}
          data-testid="carom-stage"
          data-phase={phase}
          data-x={end[0]}
          data-y={end[1]}
          data-cushion={r.cushion}
        >
          {done && res?.tier === "perfect" && <span className={ui.flash} />}
          <svg
            viewBox={tall ? `0 0 ${VIEW_H} ${VIEW_W + 3}` : `0 0 ${VIEW_W} ${VIEW_H + 3}`}
            className={ui.svg}
            data-press={phase === "ask" || undefined}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            <Shades id={gid} hues={["ivory", "gold"]} />
            <Table id={gid} tall={tall} />
            {/* The table in its own measures, for the pointer. */}
            <g ref={tableRef} transform={tall ? "matrix(0 1 1 0 0 0)" : undefined} data-testid="carom-board">
              <rect width={VIEW_W} height={VIEW_H} fill="none" />
            </g>
            <g key={index} className={s.come}>
              {/* The line the middle of the ball bounces off: this is where you tap. */}
              <rect x={X0} y={Y0} width={tall ? Y1 - Y0 : X1 - X0} height={tall ? X1 - X0 : Y1 - Y0} className={s.railLine} data-ask={phase === "ask" ? "" : undefined} />
              {phase === "ask" && (
                <g className={s.aim}>
                  <line x1={startX} y1={startY} x2={aimX} y2={aimY} />
                  <path d="M-3.2 -2.5 L0 0 L-3.2 2.5" transform={`translate(${aimX} ${aimY}) rotate(${deg})`} />
                </g>
              )}
              {rolled.length > 1 && [s.trailBack, s.trail].map((className) => <polyline key={className} points={rolled.map((p) => P(p).join(" ")).join(" ")} className={className} />)}
              {touched.map((p, i) => {
                const [x, y] = P(p);
                const [nx, ny] = beside(p);
                return (
                  <g key={i}>
                    <circle cx={x} cy={y} r={5} className={s.kiss} />
                    <g transform={`translate(${nx} ${ny})`}>
                      <g className={s.count} data-last={i + 1 === r.cushion ? "" : undefined}>
                        <circle r={3.1} />
                        <text textAnchor="middle" y={1.55} fontSize={4.5}>
                          {i + 1}
                        </text>
                      </g>
                    </g>
                  </g>
                );
              })}
              {done && res?.at && (
                <g className={s.gap} data-tier={res.tier}>
                  {[0, 1].map((i) => (
                    <line key={i} x1={P(res.at!)[0]} y1={P(res.at!)[1]} x2={ex} y2={ey} />
                  ))}
                </g>
              )}
              {mark && (
                <g transform={`translate(${P(mark).join(" ")})`}>
                  {!res && <circle r={9} className={s.halo} />}
                  <g className={s.mark} data-set={res ? "" : undefined}>
                    <path d="M0 -4.4 L3.5 0 L0 4.4 L-3.5 0Z" />
                    <path d="M0 -2.6 L2 0 L0 2.6 L-2 0Z" className={s.shine} />
                  </g>
                </g>
              )}
              {done && <circle cx={ex} cy={ey} r={6} className={s.truth} />}
              <ellipse cx={bx + 0.5} cy={by + 1} rx={BALL * 1.02} ry={BALL * 0.95} className={s.shadow} />
              <g transform={`translate(${bx} ${by})`}>
                <g className={done ? s.stop : undefined}>
                  <Ball id={gid} hue="ivory" r={BALL} />
                </g>
              </g>
              {phase === "roll" && (
                <g transform={`translate(${startX} ${startY}) rotate(${deg})`} aria-hidden>
                  <g className={s.cue}>
                    <path d="M-3 -.5 L-52 -1.4 V1.4 L-3 .5Z" fill="#ffcf8a" />
                    <path d="M-34 -1.07 L-52 -1.4 V1.4 L-34 1.07Z" fill="#e0356a" />
                    <path d="M-3 -.5 L-5 -.54 V.54 L-3 .5Z" fill="#5fc4ff" />
                  </g>
                </g>
              )}
            </g>
          </svg>
        </div>
        <Aside
          goal={
            <>
              <b data-words>{ORD[r.cushion]} cushion</b>
              {first}
            </>
          }
          hint={phase === "ask" ? <><span className={s.phone}>{first}. </span>Tap the rail, slide, let go.</> : null}
          result={res && done ? { tier: res.tier, detail: res.at === null ? "no mark" : res.off < 0.5 ? "dead on" : `${res.off.toFixed(1)} cm off` } : null}
          next={done ? { text: index + 1 < ROUNDS ? "Next shot" : "See results", onClick: next, testId: "carom-next" } : null}
        />
      </div>
    </div>
  );
}
