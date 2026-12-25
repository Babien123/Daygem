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
import { AIM_MS, createRounds, groundAt, type Mark, posAt, READY_MS, ROUNDS, scoreMark, VIEW_H, VIEW_W } from "./logic";
import s from "./Lob.module.css";

/** ready: ball on the tower · fly: visible flight · aim: ball gone, tap the ground · reveal: it lands */
type Phase = "ready" | "fly" | "aim" | "reveal";

const BALL_R = 2.2;
const TRAIL_STEP = 0.07;

export function LobGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const flow = useEstimationRounds<Mark>(ROUNDS, onFinish);
  const { index } = flow;
  const [phase, setPhase] = useState<Phase>("ready");
  const [t, setT] = useState(0);
  const [landed, setLanded] = useState(false);
  const [held, setHeld] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const phaseRef = useRef<Phase>("ready");
  const aimAt = useRef(0);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef<number | null>(null);
  const gid = useId().replace(/:/g, "");
  const r = rounds[index]!;
  const tVis = r.flight * r.shown;
  const X = useCallback((x: number) => (r.flip ? VIEW_W - x : x), [r.flip]);

  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  // The throw (ready -> fly -> aim) and the landing (reveal), time-based.
  // One animation runs through ready and fly (so the switch to "fly" doesn't restart it), another for the landing.
  const anim = phase === "ready" || phase === "fly" ? "throw" : phase === "reveal" ? "land" : null;
  useEffect(() => {
    if (anim === null) return;
    let raf = 0;
    const startAt = performance.now();
    const loop = (now: number) => {
      const el = Math.max(0, now - startAt) / 1000;
      if (phaseRef.current === "ready") {
        if (el * 1000 >= READY_MS) {
          go("fly");
          sfx.whoosh();
        }
      } else if (phaseRef.current === "fly") {
        const ft = el - READY_MS / 1000;
        if (ft >= tVis) {
          setT(tVis);
          aimAt.current = now;
          go("aim");
          return;
        }
        setT(Math.max(0, ft));
      } else if (phaseRef.current === "reveal") {
        // Speed up the rest of the flight a little so the answer doesn't drag.
        const ft = tVis + el * 1.25;
        if (ft >= r.flight) {
          setT(r.flight);
          setLanded(true);
          sfx.thud();
          return;
        }
        setT(ft);
      } else return;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [anim, index, tVis, r.flight]);

  const lock = useCallback(
    (at: number | null) => {
      if (phaseRef.current !== "aim") return;
      flow.record(scoreMark(r, at, performance.now() - aimAt.current, flow.streak()));
      dragging.current = null;
      setHover(null);
      if (at !== null) sfx.place();
      go("reveal");
    },
    [r, flow],
  );
  const lockRef = useRef(lock);
  lockRef.current = lock;

  useEffect(() => {
    if (phase !== "aim") return;
    const id = window.setTimeout(() => {
      sfx.timeUp();
      lockRef.current(null);
    }, AIM_MS);
    return () => window.clearTimeout(id);
  }, [phase, index]);

  const next = useCallback(() => {
    if (phaseRef.current !== "reveal") return;
    if (flow.advance()) {
      setLanded(false);
      setHeld(null);
      setT(0);
      go("ready");
    }
  }, [flow]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && phaseRef.current === "reveal" && landed) next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, landed]);

  /** Board x (unflipped) under the pointer. */
  const pick = (e: ReactPointerEvent) => {
    const p = svgPoint(svgRef.current, e.clientX, e.clientY);
    if (!p) return null;
    const vx = Math.max(2, Math.min(VIEW_W - 2, p.x));
    return r.flip ? VIEW_W - vx : vx;
  };
  const onDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (phaseRef.current !== "aim" || e.button !== 0) return;
    const x = pick(e);
    if (x === null) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic pointer */
    }
    dragging.current = e.pointerId;
    setHeld(x);
    sfx.select(1);
  };
  const onMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (phaseRef.current !== "aim") return;
    const x = pick(e);
    if (x === null) return;
    if (dragging.current === e.pointerId) setHeld(x);
    else if (e.pointerType === "mouse") setHover(x);
  };
  const onUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (dragging.current !== e.pointerId) return;
    dragging.current = null;
    lock(pick(e) ?? held);
  };

  const res = phase === "reveal" ? flow.current : undefined;
  const [bx, by] = posAt(r, t);
  const trail: [number, number][] = [];
  for (let k = TRAIL_STEP; k < Math.min(t, tVis); k += TRAIL_STEP) trail.push(posAt(r, k));
  const hidden: [number, number][] = [];
  if (phase === "reveal") for (let k = Math.ceil(tVis / TRAIL_STEP) * TRAIL_STEP; k < t; k += TRAIL_STEP) hidden.push(posAt(r, k));
  const vanish = posAt(r, tVis);
  const ballShown = phase === "ready" || phase === "fly" || phase === "reveal";
  const mark = res ? res.at : (held ?? hover);
  const ghost = !res && held === null && hover !== null;

  // Ground polygon and distance ticks (every 20 m from the tower).
  const gl = groundAt(r, 0);
  const gr = groundAt(r, VIEW_W);
  // A slope can run below the usual frame: make the frame taller so the landing and the scale stay in it.
  const viewH = Math.max(VIEW_H, Math.ceil(Math.max(gl, gr) + 9));
  const ground = `M${X(0)} ${gl} L${X(VIEW_W)} ${gr} L${X(VIEW_W)} ${viewH + 2} L${X(0)} ${viewH + 2}Z`;
  const ticks: number[] = [];
  for (let d = 20; r.x0 + d < VIEW_W - 4; d += 20) ticks.push(r.x0 + d);
  const towerBase = groundAt(r, r.x0) + 4;
  const windDir = r.ax === 0 ? 0 : (r.ax > 0) !== r.flip ? 1 : -1;
  const windLevel = Math.abs(r.ax) > 24 ? 3 : Math.abs(r.ax) > 18 ? 2 : 1;

  let prompt: ReactNode;
  if (res && landed)
    prompt =
      res.points > 0 ? (
        <PointsLine points={res.points} parts={judgedParts(res)} multiplier={res.multiplier} />
      ) : (
        <PointsLine points={0} parts={[]} multiplier={1} missText={res.at === null ? "Time's up · +0" : "+0 · way off"} />
      );
  else if (res) prompt = <span className={s.wait}>And down it comes…</span>;
  else if (phase === "aim")
    prompt = (
      <span>
        Tap where it <span className={ui.target}>lands</span>
      </span>
    );
  else prompt = <span>Watch the throw…</span>;

  const detail = !res ? "" : res.at === null ? "no mark" : Math.abs(res.signed) < 0.5 ? "dead on" : `${Math.abs(res.signed).toFixed(0)} m ${res.signed < 0 ? "short" : "long"}`;

  return (
    <div className={ui.game} data-testid="lob">
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={flow.score} timer={phase === "aim" ? { key: `t${index}`, ms: AIM_MS } : null} />
      <div className={`${ui.stage} ${s.stage}`} style={{ aspectRatio: `${VIEW_W} / ${viewH}` }} data-tier={res && landed ? res.tier : undefined} data-testid="lob-stage" data-phase={phase} data-land={X(r.landX)} data-landed={landed ? "" : undefined}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEW_W} ${viewH}`}
          className={s.svg}
          key={index}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onPointerLeave={() => setHover(null)}
          data-testid="lob-board"
          data-aim={phase === "aim" ? "" : undefined}
        >
          <defs>
            <linearGradient id={`g${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2b2620" />
              <stop offset="1" stopColor="#141217" />
            </linearGradient>
            <radialGradient id={`b${gid}`} cx="0.35" cy="0.35" r="0.7">
              <stop offset="0" stopColor="#fff8e1" />
              <stop offset="0.5" stopColor="#ffd77a" />
              <stop offset="1" stopColor="#d98a2b" />
            </radialGradient>
          </defs>
          {/* Wind */}
          {windDir !== 0 && (
            <g className={s.wind} data-dir={windDir}>
              {[22, 40, 58].map((y, k) => (
                <line key={k} x1={0} x2={14} y1={y} y2={y} style={{ animationDelay: `${k * 380}ms`, animationDuration: `${1600 - windLevel * 300}ms` }} />
              ))}
            </g>
          )}
          {/* Ground and tower */}
          <path d={ground} fill={`url(#g${gid})`} />
          <path d={`M${X(0)} ${gl} L${X(VIEW_W)} ${gr}`} className={s.horizon} />
          {ticks.map((x, k) => (
            <g key={k} className={s.tick}>
              <line x1={X(x)} x2={X(x)} y1={groundAt(r, x)} y2={groundAt(r, x) + 2.2} />
              <text x={X(x)} y={groundAt(r, x) + 7.2} textAnchor="middle">
                {(k + 1) * 20}
              </text>
            </g>
          ))}
          <rect x={X(r.x0) - 4} y={r.y0 + BALL_R} width={8} height={towerBase - r.y0 - BALL_R} rx={1} className={s.tower} />
          {/* Trail and ball */}
          {trail.map(([x, y], k) => (
            <circle key={k} cx={X(x)} cy={y} r={0.75} className={s.trail} />
          ))}
          {hidden.map(([x, y], k) => (
            <circle key={k} cx={X(x)} cy={y} r={0.6} className={s.hidden} />
          ))}
          {phase !== "ready" && phase !== "fly" && <circle cx={X(vanish[0])} cy={vanish[1]} r={3} className={s.poof} />}
          {ballShown && <circle cx={X(bx)} cy={by} r={BALL_R} fill={`url(#b${gid})`} className={s.ball} />}
          {landed && (
            <g className={s.dust}>
              {[-1, 1].map((dir) => [0, 1, 2].map((k) => <circle key={`${dir}${k}`} cx={X(r.landX)} cy={r.landY} r={0.9 - k * 0.2} style={{ ["--dx" as string]: `${dir * (4 + k * 3)}px`, ["--dy" as string]: `${-2 - k * 1.5}px` }} />))}
              <ellipse cx={X(r.landX)} cy={r.landY + 0.4} rx={5} ry={1.4} className={s.crater} />
            </g>
          )}
          {/* Your flag */}
          {mark !== null && (
            <g className={s.flag} data-ghost={ghost ? "" : undefined}>
              <line x1={X(mark)} x2={X(mark)} y1={groundAt(r, mark) - 9} y2={groundAt(r, mark)} />
              <path d={`M${X(mark)} ${groundAt(r, mark) - 9} l${r.flip ? -5 : 5} 1.8 l${r.flip ? 5 : -5} 1.8Z`} />
            </g>
          )}
          {landed && res?.at !== null && res && (
            <line x1={X(res.at!)} x2={X(r.landX)} y1={groundAt(r, res.at!) + 1.2} y2={r.landY + 1.2} className={s.gap} data-tier={res.tier} />
          )}
        </svg>
        {res && landed && <EstimationVerdict tier={res.tier} detail={detail} />}
        {windDir !== 0 && (
          <span className={s.windTag} data-testid="lob-wind">
            Wind {windDir > 0 ? "→".repeat(windLevel) : "←".repeat(windLevel)}
          </span>
        )}
      </div>
      <div className={ui.footer}>
        {res ? (
          landed ? (
            <button type="button" className={ui.go} onClick={next} ref={focusNoScroll} data-testid="lob-next">
              {index + 1 < ROUNDS ? "Next throw" : "See results"} →
            </button>
          ) : null
        ) : (
          <p className={ui.hint}>{phase === "aim" ? "Tap the ground · slide to adjust, let go to plant the flag" : "It vanishes mid-air. Keep your eye on the curve."}</p>
        )}
      </div>
    </div>
  );
}
