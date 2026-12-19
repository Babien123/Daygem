"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fitBox, polyline, toMap, WORLD } from "@/games/kit/atlas";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { useAnimatedViewBox } from "@/games/kit/useViewBox";
import { WorldMap } from "@/games/kit/WorldMap";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, compassWord, createRounds, rhumbPoints, ROUND_MS, ROUNDS, scoreAim } from "./logic";
import s from "./Heading.module.css";

type Phase = "aim" | "reveal";
const C = 100;
const R = 86;
const WORLD_VIEW: [number, number, number, number] = [0, 20, WORLD.width, WORLD.height - 40];

/** Tip of a needle at heading b (0 = up). */
const tip = (b: number, len: number): [number, number] => [C + Math.sin((b * Math.PI) / 180) * len, C - Math.cos((b * Math.PI) / 180) * len];

function Needle({ b, tone }: { b: number; tone: "aim" | "true" }) {
  const [x, y] = tip(b, R - 30);
  const [lx, ly] = tip(b + 90, 5);
  const [rx, ry] = tip(b - 90, 5);
  return (
    <g className={s.needle} data-tone={tone}>
      <polygon points={`${x},${y} ${lx},${ly} ${rx},${ry}`} />
      <circle cx={x} cy={y} r={3.4} />
    </g>
  );
}

function arcPath(a: number, b: number, r: number) {
  let d = ((b - a + 540) % 360) - 180;
  const [x0, y0] = tip(a, r);
  const [x1, y1] = tip(a + d, r);
  return `M${x0},${y0} A${r},${r} 0 0 ${d > 0 ? 1 : 0} ${x1},${y1}`;
}

export function HeadingGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("aim");
  const [aim, setAim] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const aimRef = useRef<number | null>(null);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const dialRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const lastTick = useRef(0);
  const r = rounds[index]!;

  const lock = useCallback(() => {
    if (phase !== "aim") return;
    const a = scoreAim(r, aimRef.current, performance.now() - askedAt.current, streakOf(answersRef.current, (x) => x.onTarget));
    answersRef.current = [...answersRef.current, a];
    setAnswers(answersRef.current);
    setPhase("reveal");
  }, [phase, r]);

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    askedAt.current = performance.now();
    aimRef.current = null;
    setAim(null);
    setPhase("aim");
  }, [index]);

  useEffect(() => {
    if (phase !== "aim") return;
    const id = window.setTimeout(lock, ROUND_MS);
    return () => window.clearTimeout(id);
  }, [phase, lock]);

  const setTo = (b: number) => {
    const v = Math.round(((b % 360) + 360) % 360);
    if (Math.floor(v / 15) !== Math.floor(lastTick.current / 15)) sfx.slide(v / 360);
    lastTick.current = v;
    aimRef.current = v;
    setAim(v);
  };

  const fromPointer = (e: React.PointerEvent) => {
    const box = dialRef.current!.getBoundingClientRect();
    const dx = e.clientX - (box.left + box.width / 2);
    const dy = e.clientY - (box.top + box.height / 2);
    if (Math.hypot(dx, dy) < 6) return;
    setTo((Math.atan2(dx, -dy) * 180) / Math.PI);
  };

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) setIndex(index + 1);
    else if (!finished.current) {
      finished.current = true;
      const all = answersRef.current;
      onFinish({
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }
  }, [index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "aim" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        e.preventDefault();
        setTo((aimRef.current ?? 0) + (e.key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? 1 : 5));
      }
      if (phase === "aim" && e.key === "Enter" && aimRef.current !== null) lock();
      else if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, lock, next]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const from = toMap([r.from.lon, r.from.lat]);
  const to = toMap([r.to.lon, r.to.lat]);
  const line = useMemo(() => rhumbPoints(r.from, r.to), [r]);
  const target = useMemo(
    () => (phase === "reveal" ? fitBox(line.map(toMap), 1.5, 0.18, 70) : fitBox([from], 1.5, 0, 260)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [phase, r],
  );
  const vb = useAnimatedViewBox(target, 650);
  const unit = vb[2] / 100;

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "aim" ? (
            <>From <b>{r.from.name}</b>, which way is <b>{r.to.name}</b>?</>
          ) : a && a.points > 0 ? (
            <PointsLine points={a.points} parts={[`${a.accuracyPoints} accuracy`, `${a.speedPoints} speed`]} multiplier={a.multiplier} />
          ) : (
            <span className={s.bad}><MissSound />{a?.aim === null ? "No heading set" : `${a?.err}° off`} · it's {Math.round(r.bearing)}° {compassWord(r.bearing)}</span>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "aim" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      <div className={s.stage} data-phase={phase}>
        <div className={s.dialWrap}>
          <svg
            ref={dialRef}
            viewBox="0 0 200 200"
            className={s.dial}
            data-testid="heading-dial"
            role="slider"
            aria-label="Compass heading"
            aria-valuemin={0}
            aria-valuemax={359}
            aria-valuenow={aim ?? 0}
            tabIndex={0}
            onPointerDown={(e) => {
              if (phase !== "aim") return;
              dragging.current = true;
              (e.currentTarget as Element).setPointerCapture(e.pointerId);
              fromPointer(e);
            }}
            onPointerMove={(e) => dragging.current && phase === "aim" && fromPointer(e)}
            onPointerUp={() => (dragging.current = false)}
            onPointerCancel={() => (dragging.current = false)}
          >
            <circle cx={C} cy={C} r={R + 8} className={s.rim} />
            <circle cx={C} cy={C} r={R} className={s.face} />
            {Array.from({ length: 72 }, (_, k) => {
              const b = k * 5;
              const major = b % 45 === 0;
              const [x0, y0] = tip(b, R - (major ? 9 : b % 15 === 0 ? 6 : 3));
              const [x1, y1] = tip(b, R - 1);
              return <line key={k} x1={x0} y1={y0} x2={x1} y2={y1} className={s.tick} data-major={major || undefined} />;
            })}
            {(["N", "E", "S", "W"] as const).map((l, k) => {
              const [x, y] = tip(k * 90, R - 20);
              return (
                <text key={l} x={x} y={y} className={s.cardinal} data-n={l === "N" || undefined} textAnchor="middle" dominantBaseline="central">
                  {l}
                </text>
              );
            })}
            {a && a.aim !== null && <path d={arcPath(a.aim, r.bearing, R - 30)} className={s.arc} data-good={a.onTarget || undefined} />}
            {phase === "reveal" && <Needle b={r.bearing} tone="true" />}
            {aim !== null && <Needle b={aim} tone="aim" />}
            <circle cx={C} cy={C} r={6} className={s.hub} />
            {aim === null && phase === "aim" && (
              <text x={C} y={C + 26} className={s.drag} textAnchor="middle">
                drag to aim
              </text>
            )}
          </svg>
          <div className={`${s.readout} num`}>
            {aim === null ? "—" : `${aim}° ${compassWord(aim)}`}
            {a && a.err !== null && <span className={s.err} data-good={a.onTarget || undefined}> · {a.err}° off</span>}
          </div>
        </div>

        <div className={s.mapWrap}>
          <WorldMap viewBox={vb}>
            {phase === "reveal" && <path d={polyline(line)} className={s.route} pathLength={1} style={{ strokeWidth: unit * 0.6 }} />}
            <circle cx={from[0]} cy={from[1]} r={unit * 1.2} className={s.fromDot} />
            {phase === "reveal" && <circle cx={to[0]} cy={to[1]} r={unit * 1.2} className={s.toDot} />}
            <text x={from[0]} y={from[1] - unit * 2.6} className={s.name} style={{ fontSize: unit * 4, strokeWidth: unit * 4 * 0.22 }} textAnchor="middle">
              {r.from.name}
            </text>
            {phase === "reveal" && (
              <text x={to[0]} y={to[1] - unit * 2.6} className={s.name} style={{ fontSize: unit * 4, strokeWidth: unit * 4 * 0.22 }} textAnchor="middle">
                {r.to.name}
              </text>
            )}
          </WorldMap>
          <span className={s.mapNote}>{phase === "reveal" ? `${r.km.toLocaleString("en-US")} km · ${Math.round(r.bearing)}° ${compassWord(r.bearing)}` : `${r.to.name}, ${r.to.country}`}</span>
        </div>
      </div>

      <div className={s.footer}>
        <span className={s.hint}>{phase === "aim" ? "North is up. Arrow keys nudge by 5° (Shift for 1°)." : "The line is a steady compass heading."}</span>
        {phase === "aim" ? (
          <button type="button" className={s.next} onClick={lock} disabled={aim === null}>
            Lock in
          </button>
        ) : (
          <button type="button" className={s.next} onClick={next} ref={focusNoScroll}>
            {index + 1 < ROUNDS ? "Next" : "See results"} →
          </button>
        )}
      </div>
    </div>
  );
}
