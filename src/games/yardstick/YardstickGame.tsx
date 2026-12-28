"use client";

import { type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Bar, Rod, Shades, Tube } from "@/games/kit/estimation-art";
import { Aside } from "@/games/kit/estimation-kit";
import { judgedParts } from "@/games/kit/estimationScore";
import { svgPoint } from "@/games/kit/estimation-rounds";
import ui from "@/games/kit/EstimationUi.module.css";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createRounds, type Draw, type Round, ROUND_MS, ROUNDS, scoreDraw, target, VIEW_H, VIEW_W } from "./logic";
import s from "./Yardstick.module.css";

type Phase = "ask" | "reveal";

/** How thick the bars are. Their ends are cut off flat, right where the length begins and ends. */
const BAR = 5;
const CUT = 0.7;
/** How far beside your bar the white copies are laid down when the answer is shown. */
const LANE = 6.6;
const deg = (rad: number) => (rad * 180) / Math.PI;
/** The same line, turned so that its light side is up. */
const upright = (d: number) => ((((d + 90) % 180) + 180) % 180) - 90;

/** Arrow tails at the ends of the white bar, that fool the eye. */
function Fins({ r }: { r: Round }) {
  if (r.fins === "none") return null;
  const a = Math.atan2(r.by - r.ay, r.bx - r.ax);
  const f = 6.5;
  const ends: [number, number, number][] = [
    [r.ax, r.ay, a + Math.PI],
    [r.bx, r.by, a],
  ];
  return ends.map(([x, y, out]) => {
    const [p, q] = [-1, 1].map((side) => {
      const t = out + (r.fins === "out" ? 0 : Math.PI) + side * 0.75;
      return `${x + Math.cos(t) * f} ${y + Math.sin(t) * f}`;
    });
    return <Tube key={out} hue="ivory" d={`M${p} L${x} ${y} L${q}`} width={2.4} />;
  });
}

/** Which side of your bar has the most air for the white copies: 1 or -1. */
function laneSide(r: Round, goal: number) {
  const air = [1, -1].map((side) => {
    let least = Infinity;
    for (let i = 0; i <= 8; i++) {
      const at = (goal * i) / 8;
      const x = r.px + Math.cos(r.dir) * at - Math.sin(r.dir) * LANE * side;
      const y = r.py + Math.sin(r.dir) * at + Math.cos(r.dir) * LANE * side;
      const t = Math.max(0, Math.min(1, ((x - r.ax) * (r.bx - r.ax) + (y - r.ay) * (r.by - r.ay)) / (r.len * r.len)));
      least = Math.min(least, x - 3, y - 3, VIEW_W - 3 - x, VIEW_H - 3 - y, Math.hypot(r.ax + (r.bx - r.ax) * t - x, r.ay + (r.by - r.ay) * t - y));
    }
    return least;
  });
  return air[0]! >= air[1]! ? 1 : -1;
}

export function YardstickGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ask");
  const [len, setLen] = useState(0);
  const [started, setStarted] = useState(false);
  const [draws, setDraws] = useState<Draw[]>([]);
  const drawsRef = useRef<Draw[]>([]);
  const phaseRef = useRef<Phase>("ask");
  const lenRef = useRef(0);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const dragging = useRef<number | null>(null);
  const lastSound = useRef(0);
  const svgRef = useRef<SVGSVGElement>(null);
  const id = useId().replace(/:/g, "");
  const r = rounds[index]!;
  const cos = Math.cos(r.dir);
  const sin = Math.sin(r.dir);

  useEffect(() => {
    const t = performance.now();
    gameStart.current = t;
    askedAt.current = t;
  }, []);

  const lock = useCallback(() => {
    if (phaseRef.current !== "ask") return;
    const drawn = lenRef.current;
    const d = drawn < 1 ? scoreDraw(r, 0, 0, 0) : scoreDraw(r, drawn, performance.now() - askedAt.current, streakOf(drawsRef.current, (x) => x.kept));
    drawsRef.current = [...drawsRef.current, d];
    setDraws(drawsRef.current);
    phaseRef.current = "reveal";
    setPhase("reveal");
    dragging.current = null;
  }, [r]);
  const lockRef = useRef(lock);
  lockRef.current = lock;

  useEffect(() => {
    if (phase !== "ask") return;
    const id = window.setTimeout(() => {
      sfx.timeUp();
      lockRef.current();
    }, ROUND_MS);
    return () => window.clearTimeout(id);
  }, [phase, index]);

  const next = useCallback(() => {
    if (phaseRef.current !== "reveal") return;
    if (index + 1 < ROUNDS) {
      askedAt.current = performance.now();
      phaseRef.current = "ask";
      lenRef.current = 0;
      setLen(0);
      setStarted(false);
      setPhase("ask");
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = drawsRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  const setTo = (v: number) => {
    const c = Math.max(0, Math.min(r.maxLen, v));
    lenRef.current = c;
    setLen(c);
    const t = performance.now();
    if (t - lastSound.current > 45) {
      lastSound.current = t;
      sfx.slide(c / r.maxLen);
    }
  };

  const project = (e: ReactPointerEvent) => {
    const p = svgPoint(svgRef.current, e.clientX, e.clientY);
    return p && (p.x - r.px) * cos + (p.y - r.py) * sin;
  };

  const onDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (phaseRef.current !== "ask") return;
    const v = project(e);
    if (v === null) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic or already released pointer */
    }
    dragging.current = e.pointerId;
    if (!started) setStarted(true);
    setTo(v);
  };
  const onMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (dragging.current !== e.pointerId) return;
    const v = project(e);
    if (v !== null) setTo(v);
  };
  const onUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (dragging.current === e.pointerId) dragging.current = null;
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phaseRef.current === "ask") {
        const step = e.shiftKey ? 2 : 0.4;
        if (e.key === "ArrowRight" || e.key === "ArrowUp") {
          setStarted(true);
          setTo(lenRef.current + step);
        }
        if (e.key === "ArrowLeft" || e.key === "ArrowDown") setTo(lenRef.current - step);
        if (e.key === "Enter" && lenRef.current > 1) lock();
      } else if (e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase === "reveal" ? draws[index] : undefined;
  const goal = target(r);
  const shown = res ? res.drawn : len;
  const refHidden = r.hides && started && !res;
  const refA = deg(Math.atan2(r.by - r.ay, r.bx - r.ax));
  const myA = deg(r.dir);
  const side = useMemo(() => laneSide(r, goal), [r, goal]);
  // The white bar comes over as many times as it takes: twice as long is two of them, half as long is one cut in half.
  const copies = Array.from({ length: Math.ceil(r.mult) }, (_, i) => ({ from: i * r.len, share: Math.min(1, r.mult - i) }));

  let prompt: ReactNode;
  if (res)
    prompt =
      res.points > 0 ? (
        <PointsLine points={res.points} parts={judgedParts(res)} multiplier={res.multiplier} />
      ) : (
        <PointsLine points={0} parts={[]} multiplier={1} missText={res.drawn < 1 ? "Time's up · +0" : "+0 · way off"} />
      );
  else
    prompt = (
      <span>
        Draw it <span className={ui.target}>{r.multLabel}</span>
      </span>
    );

  const off = res && Math.abs(res.drawn - goal) > 0.4 ? { from: Math.min(res.drawn, goal), len: Math.abs(res.drawn - goal), long: res.drawn > goal } : null;
  return (
    <div className={ui.game}>
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={sumPoints(draws)} timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null} />
      <div className={ui.split}>
        <div className={`${k.stage} ${ui.board}`} data-testid="yardstick-stage" data-phase={phase} data-target={goal.toFixed(3)} data-tier={res?.tier}>
          {res?.tier === "perfect" && <span className={ui.flash} />}
          <svg
            ref={svgRef}
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            className={ui.svg}
            data-press={!res || undefined}
            key={index}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            data-testid="yardstick-board"
            data-px={r.px}
            data-py={r.py}
            data-dir={r.dir}
          >
            <Shades id={id} hues={["ivory", "gold"]} />
            {/* The white bar, and a question mark in its place while it hides. */}
            <g className={s.ref} data-hidden={refHidden || undefined}>
              <g transform="translate(0.7 1.8)">
                <Rod x={r.ax} y={r.ay} deg={refA} len={r.len} width={BAR} rx={CUT} className={s.shade} />
              </g>
              <Bar id={id} hue="ivory" x={r.ax} y={r.ay} deg={refA} len={r.len} width={BAR} rx={CUT} />
              <Fins r={r} />
            </g>
            {refHidden && (
              <text x={(r.ax + r.bx) / 2} y={(r.ay + r.by) / 2} className={s.gone}>
                ?
              </text>
            )}

            {/* The rail, the stop it starts from, and your bar. */}
            <line x1={r.px} y1={r.py} x2={r.px + cos * r.maxLen} y2={r.py + sin * r.maxLen} className={s.rail} />
            <g transform={`translate(${r.px} ${r.py}) rotate(${myA})`}>
              {!started && !res && (
                <g className={s.way}>
                  {[4, 9, 14].map((x, i) => (
                    <path key={x} d={`M${x} -2.6 l2.8 2.6 l-2.8 2.6`} style={{ animationDelay: `${i * 160}ms` }} />
                  ))}
                </g>
              )}
              {len > 0 && !res && <circle cx={shown} r={7} className={s.halo} />}
            </g>
            {shown > 0 && (
              <>
                <g transform="translate(0.7 1.8)">
                  <Rod x={r.px} y={r.py} deg={myA} len={shown} width={BAR} rx={CUT} className={s.shade} />
                </g>
                <Bar id={id} hue="gold" x={r.px} y={r.py} deg={myA} len={shown} width={BAR} rx={CUT} />
              </>
            )}
            <rect x={-2.8} y={-4.8} width={2.8} height={9.6} rx={1.1} className={s.stop} transform={`translate(${r.px} ${r.py}) rotate(${myA})`} />

            {res && (
              <>
                {copies.map((c, i) => {
                  const mid = c.from + (r.len * c.share) / 2;
                  const fly = {
                    "--x0": `${(r.ax + r.bx) / 2}px`,
                    "--y0": `${(r.ay + r.by) / 2}px`,
                    "--a0": `${upright(refA)}deg`,
                    "--x1": `${r.px + cos * mid - sin * LANE * side}px`,
                    "--y1": `${r.py + sin * mid + cos * LANE * side}px`,
                    "--a1": `${upright(myA)}deg`,
                    "--cut": c.share,
                    animationDelay: `${150 + i * 220}ms`,
                  } as CSSProperties;
                  return (
                    <g key={c.from} className={s.fly} style={fly}>
                      <Bar id={id} hue="ivory" x={-r.len / 2} y={0} deg={0} len={r.len} width={BAR} rx={CUT} />
                      <rect x={-r.len / 2} y={-BAR / 2} width={r.len} height={BAR} rx={CUT} className={s.seam} />
                    </g>
                  );
                })}
                <g transform={`translate(${r.px} ${r.py}) rotate(${myA})`}>
                  <g className={s.verdict}>
                    {off && res.drawn >= 1 && <rect x={off.from} y={-BAR / 2} width={off.len} height={BAR} rx={CUT} className={s.off} data-long={off.long || undefined} data-tier={res.tier} />}
                    <line x1={goal} x2={goal} y1={side > 0 ? -4.6 : -LANE - 4.6} y2={side > 0 ? LANE + 4.6 : 4.6} className={s.goal} />
                  </g>
                </g>
              </>
            )}
          </svg>
        </div>
        <Aside
          goal={
            <>
              <b data-words>{r.multLabel[0]!.toUpperCase() + r.multLabel.slice(1)}</b>
              as the white bar
            </>
          }
          hint={
            <span className={s.help}>
              {r.hides ? "The white bar hides once you start drawing." : "Drag anywhere to pull your bar out along the dots."} Arrow keys move it a little.
            </span>
          }
          action={
            res ? undefined : (
              <button type="button" className={k.next} onClick={lock} disabled={len < 1} data-testid="yardstick-lock">
                {len >= 1 ? "Lock in" : r.hides && !started ? "Drag to draw. It hides!" : "Drag out your bar"}
              </button>
            )
          }
          result={
            res
              ? { tier: res.tier, detail: res.drawn < 1 ? "nothing drawn" : Math.abs(res.signed) < 0.05 ? "dead on" : `${Math.abs(res.signed).toFixed(1)}% too ${res.signed < 0 ? "short" : "long"}` }
              : null
          }
          next={res ? { text: index + 1 < ROUNDS ? "Next line" : "See results", onClick: next } : null}
        />
      </div>
    </div>
  );
}
