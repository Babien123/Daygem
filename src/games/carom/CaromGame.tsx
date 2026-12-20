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
import { along, BALL_R, createRounds, type Mark, pathLength, type Pt, ROUND_MS, ROUNDS, scoreMark, snapToRail, VIEW_H, VIEW_W, X0, X1, Y0, Y1 } from "./logic";
import s from "./Carom.module.css";

type Phase = "ask" | "roll" | "done";

/** Rolling speed on the reveal, board units per second. */
const ROLL = 120;
const ORD = ["", "1st", "2nd", "3rd"];

export function CaromGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const flow = useEstimationRounds<Mark>(ROUNDS, onFinish);
  const { index } = flow;
  const [phase, setPhase] = useState<Phase>("ask");
  const [dist, setDist] = useState(0);
  const [held, setHeld] = useState<Pt | null>(null);
  const phaseRef = useRef<Phase>("ask");
  const askedAt = useRef(0);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef<number | null>(null);
  const gid = useId().replace(/:/g, "");
  const r = rounds[index]!;
  const total = useMemo(() => pathLength(r.path), [r.path]);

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
    const p = svgPoint(svgRef.current, e.clientX, e.clientY);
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
  const aimEnd: Pt = [r.ball[0] + Math.cos(r.angle) * r.aim, r.ball[1] + Math.sin(r.angle) * r.aim];
  const head = (a: number) => {
    const [x, y] = aimEnd;
    return `M${x + Math.cos(a + 2.6) * 3} ${y + Math.sin(a + 2.6) * 3} L${x} ${y} L${x + Math.cos(a - 2.6) * 3} ${y + Math.sin(a - 2.6) * 3}`;
  };
  // Sights (diamonds) along the rails, like a real table.
  const sights: Pt[] = [];
  for (let k = 1; k < 8; k++) if (k !== 4) sights.push([X0 + ((X1 - X0) * k) / 8, Y0 - 6.2], [X0 + ((X1 - X0) * k) / 8, Y1 + 6.2]);
  for (let k = 1; k < 4; k++) sights.push([X0 - 6.2, Y0 + ((Y1 - Y0) * k) / 4], [X1 + 6.2, Y0 + ((Y1 - Y0) * k) / 4]);

  let prompt: ReactNode;
  if (res && done)
    prompt =
      res.points > 0 ? (
        <PointsLine points={res.points} parts={judgedParts(res)} multiplier={res.multiplier} />
      ) : (
        <PointsLine points={0} parts={[]} multiplier={1} missText={res.at === null ? "Time's up · +0" : "+0 · way off"} />
      );
  else if (res) prompt = <span className={s.wait}>Rolling…</span>;
  else
    prompt = (
      <span>
        Where does it hit the <span className={ui.target}>{ORD[r.cushion]}</span> cushion?
      </span>
    );

  return (
    <div className={ui.game} data-testid="carom">
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={flow.score} timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null} />
      <div
        className={`${ui.stage} ${s.stage}`}
        data-tier={res && done ? res.tier : undefined}
        data-testid="carom-stage"
        data-phase={phase}
        data-x={end[0]}
        data-y={end[1]}
        data-cushion={r.cushion}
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
          data-testid="carom-board"
        >
          <defs>
            <radialGradient id={`felt${gid}`} cx="0.5" cy="0.45" r="0.7">
              <stop offset="0" stopColor="#17352b" />
              <stop offset="1" stopColor="#0d1f19" />
            </radialGradient>
            <radialGradient id={`ball${gid}`} cx="0.35" cy="0.32" r="0.75">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="0.6" stopColor="#ece6da" />
              <stop offset="1" stopColor="#a89f8f" />
            </radialGradient>
          </defs>
          <rect x={X0 - BALL_R - 7} y={Y0 - BALL_R - 7} width={X1 - X0 + BALL_R * 2 + 14} height={Y1 - Y0 + BALL_R * 2 + 14} rx={5} className={s.frame} />
          <rect x={X0 - BALL_R} y={Y0 - BALL_R} width={X1 - X0 + BALL_R * 2} height={Y1 - Y0 + BALL_R * 2} rx={1.5} fill={`url(#felt${gid})`} className={s.felt} />
          {sights.map(([x, y], k) => (
            <path key={k} d={`M${x} ${y - 1} L${x + 0.8} ${y} L${x} ${y + 1} L${x - 0.8} ${y}Z`} className={s.sight} />
          ))}
          {/* the rail line the ball's centre bounces off, faint, so the tap target is clear */}
          <rect x={X0} y={Y0} width={X1 - X0} height={Y1 - Y0} className={s.railLine} />
          {/* aim */}
          {phase === "ask" && (
            <g className={s.aim}>
              <line x1={r.ball[0]} y1={r.ball[1]} x2={aimEnd[0]} y2={aimEnd[1]} />
              <path d={head(r.angle)} />
            </g>
          )}
          {/* the shot */}
          {rolled.length > 1 && <polyline points={rolled.map((p) => p.join(" ")).join(" ")} className={s.trail} />}
          {phase !== "ask" &&
            r.path.slice(1, leg + 1).map(([x, y], k) => <circle key={k} cx={x} cy={y} r={2.2} className={s.kiss} />)}
          {done && (
            <g className={s.truth}>
              <circle cx={end[0]} cy={end[1]} r={2} className={s.truthDot} />
              <circle cx={end[0]} cy={end[1]} r={5} className={s.truthRing} />
            </g>
          )}
          {done && res?.at && <line x1={res.at[0]} y1={res.at[1]} x2={end[0]} y2={end[1]} className={s.gap} data-tier={res.tier} />}
          <circle cx={ball[0]} cy={ball[1]} r={BALL_R} fill={`url(#ball${gid})`} className={s.ball} />
          {mark && (
            <g className={s.mark}>
              {!res && <circle cx={mark[0]} cy={mark[1]} r={6} className={s.halo} />}
              <path d={`M${mark[0]} ${mark[1] - 2.6} L${mark[0] + 2} ${mark[1]} L${mark[0]} ${mark[1] + 2.6} L${mark[0] - 2} ${mark[1]}Z`} />
            </g>
          )}
        </svg>
        {res && done && <EstimationVerdict tier={res.tier} detail={res.at === null ? "no mark" : res.off < 0.5 ? "dead on" : `${res.off.toFixed(1)} cm off`} place={end[1] < (Y0 + Y1) / 2 ? "bottom" : "top"} />}
        {phase === "ask" && (
          <span className={s.chip}>{r.cushion === 1 ? "Straight to the cushion" : `${r.cushion - 1} bounce${r.cushion > 2 ? "s" : ""} first`}</span>
        )}
      </div>
      <div className={ui.footer}>
        {done ? (
          <button type="button" className={ui.go} onClick={next} ref={focusNoScroll} data-testid="carom-next">
            {index + 1 < ROUNDS ? "Next shot" : "See results"} →
          </button>
        ) : phase === "ask" ? (
          <p className={ui.hint}>Tap the cushion · slide along it, let go to mark</p>
        ) : null}
      </div>
    </div>
  );
}
