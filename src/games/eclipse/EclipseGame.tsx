"use client";

import { type ReactNode, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { EstimationVerdict } from "@/games/kit/EstimationVerdict";
import ui from "@/games/kit/EstimationUi.module.css";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { BALL_R, ballX, createRounds, LATE_MS, READY_MS, ROUNDS, scoreTap, type Tap, VIEW_H, VIEW_W } from "./logic";
import s from "./Eclipse.module.css";

type Phase = "ready" | "run" | "reveal";

const LANE = 50;
const WALL_TOP = 28;
const WALL_BOT = 72;

const KIND_HINT: Record<string, string> = {
  steady: "Steady speed",
  slowing: "It's slowing down",
  speeding: "It's speeding up",
  bounce: "It bounces off the post",
};

export function EclipseGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [taps, setTaps] = useState<Tap[]>([]);
  const [t, setT] = useState(0);
  const tapsRef = useRef<Tap[]>([]);
  const phaseRef = useRef<Phase>("ready");
  const rollAt = useRef(0);
  const revealAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const id = useId().replace(/:/g, "");
  const r = rounds[index]!;

  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  const resolve = useCallback(
    (tapMs: number | null) => {
      if (phaseRef.current !== "run") return;
      const tap = scoreTap(r, tapMs, streakOf(tapsRef.current, (x) => x.kept));
      tapsRef.current = [...tapsRef.current, tap];
      setTaps(tapsRef.current);
      if (tapMs !== null) setT(tapMs);
      revealAt.current = performance.now();
      go("reveal");
    },
    [r],
  );
  const resolveRef = useRef(resolve);
  resolveRef.current = resolve;

  // Ready pause, then the roll. Time-based, so it runs the same at any refresh rate.
  useEffect(() => {
    if (phase === "reveal") return;
    let raf = 0;
    if (index === 0 && !gameStart.current) gameStart.current = performance.now();
    const readyAt = performance.now();
    const loop = (now: number) => {
      if (phaseRef.current === "ready") {
        if (now - readyAt >= READY_MS) {
          rollAt.current = now;
          go("run");
        }
        setT(0);
      } else if (phaseRef.current === "run") {
        const el = Math.max(0, now - rollAt.current);
        setT(el);
        if (el > r.targetMs + LATE_MS) {
          resolveRef.current(null);
          return;
        }
      } else return;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, phase === "reveal"]);

  const tap = useCallback(() => {
    if (phaseRef.current === "run") {
      sfx.tap();
      resolve(Math.max(0, performance.now() - rollAt.current));
    }
  }, [resolve]);

  const next = useCallback(() => {
    if (phaseRef.current !== "reveal") return;
    if (index + 1 < ROUNDS) {
      go("ready");
      setT(0);
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = tapsRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " && !e.repeat) {
        e.preventDefault();
        if (phaseRef.current === "reveal") next();
        else tap();
      } else if (e.key === "Enter" && phaseRef.current === "reveal") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tap, next]);

  const res = phase === "reveal" ? taps[index] : undefined;
  const X = (x: number) => (r.flip ? VIEW_W - x : x);
  const wallA = Math.min(X(r.wallFrom), X(r.wallTo));
  const wallW = Math.abs(r.wallTo - r.wallFrom);
  const bx = X(ballX(r, phase === "ready" ? 0 : t));
  const trail = phase === "run" ? [40, 80, 120].map((dt) => X(ballX(r, t - dt))) : [];
  // On reveal: a strobe of where the ball really was, every 100 ms, behind the wall.
  const strobe: number[] = [];
  if (res) for (let k = 0; k * 100 <= r.targetMs; k++) strobe.push(X(ballX(r, k * 100)));
  const tx = X(ballX(r, r.targetMs));

  let prompt: ReactNode;
  if (res)
    prompt =
      res.points > 0 ? (
        <PointsLine points={res.points} parts={[`${res.accuracy} timing`]} multiplier={res.multiplier} />
      ) : (
        <PointsLine points={0} parts={[]} multiplier={1} missText={res.offMs === null ? "Too late · +0" : "+0 · way off"} />
      );
  else prompt = r.kind === "bounce" ? "Tap when it comes back out" : "Tap when it hits the gold line";

  const detail = !res ? "" : res.offMs === null ? "no tap" : res.offMs === 0 ? "dead on" : `${Math.abs(res.offMs)} ms ${res.offMs < 0 ? "early" : "late"}`;

  return (
    <div className={ui.game}>
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={sumPoints(taps)} timer={null} />
      <button
        type="button"
        className={`${ui.stage} ${s.stage}`}
        data-testid="eclipse-stage"
        data-phase={phase}
        data-target-ms={r.targetMs}
        data-tier={res?.tier}
        aria-label={phase === "reveal" ? "Next" : "Tap"}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          tap();
        }}
        // The tap that stops the ball also ends in a click: don't let it skip the reveal.
        onClick={() => phaseRef.current === "reveal" && performance.now() - revealAt.current > 600 && next()}
        onContextMenu={(e) => e.preventDefault()}
      >
        <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className={s.svg} key={index} aria-hidden>
          <defs>
            <linearGradient id={`w${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2a2630" />
              <stop offset="1" stopColor="#1a181e" />
            </linearGradient>
            <radialGradient id={`b${id}`} cx="0.35" cy="0.35" r="0.7">
              <stop offset="0" stopColor="#fff8e1" />
              <stop offset="0.5" stopColor="#ffd77a" />
              <stop offset="1" stopColor="#d98a2b" />
            </radialGradient>
            <pattern id={`p${id}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="3" height="6" fill="rgba(255,255,255,0.025)" />
            </pattern>
          </defs>
          {/* Track */}
          <line x1="4" x2={VIEW_W - 4} y1={LANE + BALL_R + 1} y2={LANE + BALL_R + 1} className={s.track} />
          {/* Ball, under the wall */}
          {trail.map((x, k) => (
            <circle key={k} cx={x} cy={LANE} r={BALL_R * (1 - k * 0.18)} fill="#ffd77a" opacity={0.18 - k * 0.05} />
          ))}
          {res && strobe.map((x, k) => <circle key={k} cx={x} cy={LANE} r={1} className={s.strobe} style={{ animationDelay: `${k * 25}ms` }} />)}
          {(phase !== "reveal" || res) && <circle cx={res ? tx : bx} cy={LANE} r={BALL_R} fill={`url(#b${id})`} className={s.ball} data-reveal={res ? "" : undefined} />}
          {/* Wall */}
          <g className={s.wall} data-open={res ? "" : undefined}>
            <rect x={wallA} y={WALL_TOP} width={wallW} height={WALL_BOT - WALL_TOP} rx={3} fill={`url(#w${id})`} />
            <rect x={wallA} y={WALL_TOP} width={wallW} height={WALL_BOT - WALL_TOP} rx={3} fill={`url(#p${id})`} />
            <rect x={wallA + 0.5} y={WALL_TOP + 0.5} width={wallW - 1} height={WALL_BOT - WALL_TOP - 1} rx={2.6} className={s.wallEdge} />
          </g>
          {/* Post (bounce rounds) */}
          {r.kind === "bounce" && (
            <g className={s.post}>
              <line x1={X(r.postX)} x2={X(r.postX)} y1={WALL_TOP - 10} y2={WALL_TOP - 1} />
              <line x1={X(r.postX)} x2={X(r.postX)} y1={WALL_BOT + 1} y2={WALL_BOT + 10} />
            </g>
          )}
          {/* Gold line */}
          <g className={s.goal}>
            <line x1={X(r.lineX)} x2={X(r.lineX)} y1={WALL_TOP - 12} y2={WALL_TOP - 1} />
            <line x1={X(r.lineX)} x2={X(r.lineX)} y1={WALL_BOT + 1} y2={WALL_BOT + 12} />
            <line x1={X(r.lineX)} x2={X(r.lineX)} y1={WALL_TOP + 2} y2={WALL_BOT - 2} className={s.goalFaint} />
          </g>
          {/* Where the ball was when you tapped */}
          {res && res.tapMs !== null && (
            <g className={s.you}>
              <circle cx={X(ballX(r, res.tapMs))} cy={LANE} r={BALL_R + 0.6} />
              <text x={X(ballX(r, res.tapMs))} y={WALL_BOT + 20} textAnchor="middle">
                you
              </text>
            </g>
          )}
          {phase === "ready" && (
            <circle cx={bx} cy={LANE} r={BALL_R + 3} className={s.readyRing} />
          )}
        </svg>
        {res && <EstimationVerdict tier={res.tier} detail={detail} />}
        <span className={s.kind} data-kind={r.kind}>
          {KIND_HINT[r.kind]}
        </span>
      </button>
      <div className={ui.footer}>
        {res ? (
          <button type="button" className={ui.go} onClick={next} autoFocus>
            {index + 1 < ROUNDS ? "Next ball" : "See results"} →
          </button>
        ) : (
          <p className={ui.hint}>
            Tap anywhere on the board<span className={ui.keys}> · or press Space</span>
          </p>
        )}
      </div>
    </div>
  );
}
