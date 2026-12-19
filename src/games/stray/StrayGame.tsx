"use client";

import { type PointerEvent, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { Burst, FloatGain } from "@/games/kit/observation-fx";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { type Answer, createRounds, KIND_TEXT, pick, ROUND_MS, ROUNDS, scoreAnswer, SIZE, step } from "./logic";
import s from "./Stray.module.css";

const DART = "M5 0 L-3.6 -3.6 L-1.6 0 L-3.6 3.6 Z";

export function StrayGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [tapped, setTapped] = useState<number | null>(null);
  const [results, setResults] = useState<Answer[]>([]);
  const [fx, setFx] = useState<{ x: number; y: number; text: string } | null>(null);
  const resultsRef = useRef<Answer[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const settled = useRef(false);
  const pos = useRef<{ x: number; y: number }[]>([]);
  const nodes = useRef<(SVGGElement | null)[]>([]);
  const r = rounds[index]!;

  const settle = useCallback((right: boolean, who: number | null) => {
    if (settled.current) return;
    settled.current = true;
    const a = scoreAnswer(right, performance.now() - askedAt.current, streakOf(resultsRef.current, (x) => x.right));
    resultsRef.current = [...resultsRef.current, a];
    setResults(resultsRef.current);
    setAnswer(a);
    setTapped(who);
    if (!right && who === null) sfx.timeUp();
  }, []);
  const settleRef = useRef(settle);
  useEffect(() => {
    settleRef.current = settle;
  });

  // Place the darts before the first paint of each round.
  useLayoutEffect(() => {
    pos.current = r.agents.map((a) => ({ x: a.x, y: a.y }));
    r.agents.forEach((a, i) => nodes.current[i]?.setAttribute("transform", `translate(${a.x} ${a.y})`));
  }, [r]);

  // Swim. Time-based, so 60 Hz and 120 Hz screens see the same speeds. Keeps swimming after the answer.
  useEffect(() => {
    if (!gameStart.current) gameStart.current = performance.now();
    askedAt.current = performance.now();
    settled.current = false;
    const t0 = performance.now();
    let last = t0;
    let raf = 0;
    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
      last = now;
      const t = Math.max(0, now - t0) / 1000;
      r.agents.forEach((a, i) => {
        const p = pos.current[i]!;
        const n = step(r, { ...a, x: p.x, y: p.y }, i === r.stray, t, dt);
        p.x = n.x;
        p.y = n.y;
        nodes.current[i]?.setAttribute("transform", `translate(${n.x.toFixed(2)} ${n.y.toFixed(2)}) rotate(${((n.dir * 180) / Math.PI).toFixed(1)})`);
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const timeout = window.setTimeout(() => settleRef.current(false, null), ROUND_MS);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timeout);
    };
  }, [r]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      setIndex(index + 1);
      setAnswer(null);
      setTapped(null);
      setFx(null);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    if (!answer) return;
    const id = window.setTimeout(next, answer.right ? 1100 : 2300);
    return () => window.clearTimeout(id);
  }, [answer, next]);

  const tap = (e: PointerEvent<SVGSVGElement>) => {
    if (answer || settled.current) return;
    e.preventDefault();
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * SIZE;
    const y = ((e.clientY - box.top) / box.height) * SIZE;
    const who = pick(pos.current, r.stray, x, y);
    if (who === null) {
      sfx.tap();
      return;
    }
    const p = pos.current[who]!;
    const right = who === r.stray;
    settle(right, who);
    const a = resultsRef.current[resultsRef.current.length - 1]!;
    setFx({ x: p.x, y: p.y, text: right ? `+${a.points}` : "Not that one" });
  };

  const res = answer ? results[index] : undefined;
  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Shoal"
        prompt={
          res ? (
            <PointsLine points={res.points} parts={["100 spotted", `${res.speed} speed`]} multiplier={res.mult} missText={`The ringed one ${KIND_TEXT[r.kind]}`} />
          ) : (
            "Find the stray"
          )
        }
        score={sumPoints(results)}
        timer={!answer ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <div className={s.arena} data-done={answer ? (answer.right ? "right" : "wrong") : undefined} data-flow={r.flow}>
        <svg
          key={index}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className={s.svg}
          onPointerDown={tap}
          data-testid="stray-arena"
          data-stray={r.stray}
          data-kind={r.kind}
          role="img"
          aria-label="A shoal of darts"
        >
          {r.flow === "swirl" && <circle cx={50} cy={50} r={28} className={s.eddy} />}
          {r.agents.map((_, i) => (
            <g
              key={i}
              ref={(el) => {
                nodes.current[i] = el;
              }}
              className={s.dart}
              data-agent={i}
              data-state={answer ? (i === r.stray ? "stray" : i === tapped ? "wrong" : "dim") : undefined}
            >
              {answer && i === r.stray && <circle r={7.5} className={s.halo} />}
              <path d={DART} />
            </g>
          ))}
        </svg>
        {fx && (
          <>
            {answer?.right && <Burst x={fx.x} y={fx.y} color="#a597ff" />}
            <FloatGain x={Math.min(82, Math.max(18, fx.x))} y={Math.max(12, fx.y)} text={fx.text} tone={answer?.right ? "good" : "bad"} />
          </>
        )}
      </div>
      <p className={s.hint}>They all swim together, except one. Tap the one that doesn&apos;t fit. One tap per shoal.</p>
    </div>
  );
}
