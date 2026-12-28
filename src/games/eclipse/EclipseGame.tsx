"use client";

import { type ReactNode, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Ball, Shades } from "@/games/kit/estimation-art";
import { Aside } from "@/games/kit/estimation-kit";
import ui from "@/games/kit/EstimationUi.module.css";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { useSize } from "@/games/kit/useSize";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { ballX, createRounds, LATE_MS, READY_MS, type Round, ROUNDS, scoreTap, type Tap, VIEW_H, VIEW_W } from "./logic";
import s from "./Eclipse.module.css";

type Phase = "ready" | "run" | "reveal";

const KIND_HINT: Record<Round["kind"], string> = {
  steady: "Steady speed",
  slowing: "It's slowing down",
  speeding: "It's speeding up",
  bounce: "It bounces off the post",
};

const SUN_R = 4.6;
/** The tips and the feet of the sun's rays. */
const RAYS = Array.from({ length: 12 }, (_, i) => {
  const at = (r: number, off: number) => `${(Math.cos(((i + off) * Math.PI) / 6) * r).toFixed(2)} ${(Math.sin(((i + off) * Math.PI) / 6) * r).toFixed(2)}`;
  return `M${at(5.5, -0.3)} L${at(8, 0)} L${at(5.5, 0.3)}Z`;
}).join("");

/** Stars on the night, as shares of its length and its width. */
const STARS = [[0.12, 0.72, 1], [0.27, 0.16, 0.7], [0.36, 0.86, 0.8], [0.5, 0.3, 0.6], [0.62, 0.74, 0.7], [0.7, 0.14, 1], [0.84, 0.62, 0.8], [0.92, 0.26, 0.6]] as const;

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
  const [boardRef, { w, h }] = useSize();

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

  // The lane runs across the board, or down it when the board is tall. `a` is along the lane, `c` across it (0 = its middle).
  const tall = h > w;
  const mid = VIEW_H / 2;
  const P = (a: number, c: number): [number, number] => (tall ? [mid + c, a] : [a, mid + c]);
  const line = (a1: number, c1: number, a2: number, c2: number) => {
    const [[x1, y1], [x2, y2]] = [P(a1, c1), P(a2, c2)];
    return { x1, y1, x2, y2 };
  };
  const block = (from: number, to: number, half: number) => (tall ? { x: mid - half, y: from, width: half * 2, height: to - from } : { x: from, y: mid - half, width: to - from, height: half * 2 });
  const X = (x: number) => (r.flip ? VIEW_W - x : x);
  const dir = r.flip ? -1 : 1;
  /** half the night's width, and how far the gold line reaches out past it */
  const half = tall ? 33 : 27;
  const reach = half + 11;
  const nightA = Math.min(X(r.wallFrom), X(r.wallTo));
  const nightB = Math.max(X(r.wallFrom), X(r.wallTo));
  const night = block(nightA, nightB, half);

  const now = phase === "ready" ? 0 : t;
  const sunAt = X(res ? ballX(r, r.targetMs) : ballX(r, now));
  /** how far it came in the last moment: its streaks are that long */
  const speed = phase === "run" ? Math.min(18, Math.abs(ballX(r, now) - ballX(r, now - 150))) : 0;
  const back = r.kind === "bounce" && ballX(r, now) < ballX(r, now - 16) ? -dir : dir;
  // On reveal: a dot where the sun was every 100 ms.
  const steps: number[] = [];
  if (res) for (let j = 0; j * 100 <= r.targetMs; j++) steps.push(X(ballX(r, j * 100)));
  const youAt = res && res.tapMs !== null ? X(ballX(r, res.tapMs)) : null;

  let prompt: ReactNode;
  if (res)
    prompt =
      res.points > 0 ? (
        <PointsLine points={res.points} parts={[`${res.accuracy} timing`]} multiplier={res.multiplier} />
      ) : (
        <PointsLine points={0} parts={[]} multiplier={1} missText={res.offMs === null ? "Too late · +0" : "+0 · way off"} />
      );
  else
    prompt =
      r.kind === "bounce" ? (
        <span>
          Tap when it comes <span className={ui.target}>back out</span>
        </span>
      ) : (
        <span>
          Tap when it hits the <span className={ui.target}>gold line</span>
        </span>
      );

  const detail = !res ? "" : res.offMs === null ? "no tap" : res.offMs === 0 ? "dead on" : `${Math.abs(res.offMs)} ms ${res.offMs < 0 ? "early" : "late"}`;

  const sun = (
    <g transform={`translate(${P(sunAt, 0).join(" ")})`}>
      <g className={s.sun} data-phase={phase} data-tier={res?.tier}>
        {res && <circle r={14} className={s.corona} />}
        <path d={RAYS} className={s.rays} transform={`rotate(${((ballX(r, now) * 5.5 * dir) % 360).toFixed(1)})`} />
        <circle r={SUN_R + 0.55} fill="#fff" />
        <Ball id={id} hue="gold" r={SUN_R} />
      </g>
    </g>
  );

  return (
    <div className={ui.game}>
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={sumPoints(taps)} />
      <div className={ui.split}>
        <button
          ref={boardRef}
          type="button"
          className={`${k.stage} ${ui.board} ${s.stage}`}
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
          {/* Day where it starts, dusk where it's going. */}
          <span className={s.haze} data-from={tall ? (r.flip ? "bottom" : "top") : r.flip ? "right" : "left"} />
          {res?.tier === "perfect" && <span className={ui.flash} />}
          <svg viewBox={tall ? `0 0 ${VIEW_H} ${VIEW_W}` : `0 0 ${VIEW_W} ${VIEW_H}`} className={ui.svg} key={index} aria-hidden>
            <Shades id={id} hues={["gold"]} />
            <defs>
              <linearGradient id={`${id}-night`} x1="0" y1="0" x2="0.35" y2="1">
                <stop offset="0" stopColor="#6d80ff" />
                <stop offset="0.5" stopColor="#4b49e6" />
                <stop offset="1" stopColor="#3b30c0" />
              </linearGradient>
            </defs>
            {/* The lane, with arrows on it that show the way. */}
            <rect {...block(-120, VIEW_W + 120, 7.6)} className={s.lane} />
            {[-7.6, 7.6].map((c) => (
              <line key={c} {...line(-120, c, VIEW_W + 120, c)} className={s.kerb} />
            ))}
            {!res &&
              [24, 33, 42].map((x) => <path key={x} d="M-1.6 -2.6 L1.2 0 L-1.6 2.6" className={s.way} transform={`translate(${P(X(x), 0).join(" ")}) rotate(${(tall ? 90 : 0) + (r.flip ? 180 : 0)})`} />)}
            {steps.map((x, j) => {
              const [cx, cy] = P(x, 0);
              return <circle key={j} cx={cx} cy={cy} r={1.15} className={s.step} style={{ animationDelay: `${120 + j * 28}ms` }} />;
            })}
            {speed > 1.5 &&
              [[-3, 0.62], [0, 1], [3, 0.72]].map(([c, len]) => <line key={c} {...line(sunAt - back * 6.6, c!, sunAt - back * (6.6 + speed * len!), c!)} className={s.streak} />)}
            {r.kind === "bounce" && <rect {...block(X(r.postX) - 1.7, X(r.postX) + 1.7, reach - 1)} rx={1.7} className={s.post} />}
            {!res && sun}
            <g className={s.night} data-open={res ? "" : undefined}>
              <rect {...night} y={night.y + 2.4} rx={5} className={s.under} />
              <rect {...night} rx={5} fill={`url(#${id}-night)`} />
              {STARS.map(([a, c, size]) => {
                const [x, y] = P(nightA + (nightB - nightA) * a, (c * 2 - 1) * (half - 2));
                return <path key={a} d="M0 -1.7 L.42 -.42 L1.7 0 L.42 .42 L0 1.7 L-.42 .42 L-1.7 0 L-.42 -.42Z" className={s.star} transform={`translate(${x} ${y}) scale(${size})`} />;
              })}
              <path d="M2.4 -5.6 A6 6 0 1 0 5.6 2.4 A4.9 4.9 0 0 1 2.4 -5.6Z" className={s.moon} transform={`translate(${P(X(r.wallFrom) + dir * 10, -half + 12).join(" ")})`} />
              <rect {...night} rx={5} className={s.rim} />
            </g>
            {/* Where you tap. Behind the night it's only a row of dots. */}
            <g className={s.goal}>
              <line {...line(X(r.lineX), -reach, X(r.lineX), -half - 1.6)} />
              <line {...line(X(r.lineX), half + 1.6, X(r.lineX), reach)} />
              <line {...line(X(r.lineX), -half + 2, X(r.lineX), half - 2)} className={s.dots} />
              {[-1, 1].map((side) => {
                const [x, y] = P(X(r.lineX), side * reach);
                return <path key={side} d="M0 -2.7 L2.7 0 L0 2.7 L-2.7 0Z" transform={`translate(${x} ${y})`} />;
              })}
            </g>
            {youAt !== null && res && Math.abs(youAt - sunAt) > 0.6 && <line {...line(youAt, 0, sunAt, 0)} className={s.gap} data-tier={res.tier} />}
            {res && sun}
            {youAt !== null && (
              <g className={s.you}>
                <circle cx={P(youAt, 0)[0]} cy={P(youAt, 0)[1]} r={SUN_R + 2.6} />
                <text x={P(youAt, tall ? 13 : 0)[0]} y={P(youAt, tall ? 0 : 16)[1] + (tall ? 2 : 0)} textAnchor={tall ? "start" : "middle"}>
                  You
                </text>
              </g>
            )}
            {phase === "ready" && <circle cx={P(sunAt, 0)[0]} cy={P(sunAt, 0)[1]} r={SUN_R + 4.4} className={s.set} />}
          </svg>
        </button>
        <Aside
          goal={
            <>
              <b data-words>{KIND_HINT[r.kind]}</b>
              {r.kind === "bounce" ? "Tap when it comes back out" : "Tap when it hits the gold line"}
            </>
          }
          hint={
            <>
              <b className={`${ui.target} ${s.kind}`}>{KIND_HINT[r.kind]}. </b>Tap anywhere on the board<span className={s.keys}>, or press Space</span>.
            </>
          }
          result={res ? { tier: res.tier, detail } : null}
          next={res ? { text: index + 1 < ROUNDS ? "Next ball" : "See results", onClick: next } : null}
        />
      </div>
    </div>
  );
}
