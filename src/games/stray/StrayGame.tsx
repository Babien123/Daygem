"use client";

import { type CSSProperties, type PointerEvent, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Beside } from "@/games/headcount/beside";
import { GameHud } from "@/games/kit/GameHud";
import { Burst, FloatGain } from "@/games/kit/observation-fx";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { type Answer, createRounds, KIND_TEXT, pick, ROUND_MS, ROUNDS, scoreAnswer, SIZE, step } from "./logic";
import { Dart, Sea } from "./Sea";
import s from "./Stray.module.css";

/** Far enough from the edge that the ring round the stray is seen whole. */
const inside = (v: number) => Math.min(SIZE - 14, Math.max(14, v));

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
    let pull = 0;
    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
      last = now;
      const t = Math.max(0, now - t0) / 1000;
      if (settled.current) pull = Math.min(1, pull + dt * 5);
      r.agents.forEach((a, i) => {
        const p = pos.current[i]!;
        const n = step(r, { ...a, x: p.x, y: p.y }, i === r.stray, t, dt);
        // After the answer the stray swims on but is held inside the board, and doesn't come in again on the other side.
        const held = settled.current && i === r.stray;
        if (!held || Math.abs(n.x - p.x) < SIZE / 2) p.x = n.x;
        if (!held || Math.abs(n.y - p.y) < SIZE / 2) p.y = n.y;
        const x = held ? p.x + (inside(p.x) - p.x) * pull : p.x;
        const y = held ? p.y + (inside(p.y) - p.y) * pull : p.y;
        nodes.current[i]?.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${((n.dir * 180) / Math.PI).toFixed(1)})`);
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
    setFx({ x: inside(p.x), y: inside(p.y), text: right ? `+${a.points}` : "Not that one" });
  };

  const res = answer ? results[index] : undefined;
  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Shoal"
        prompt={!answer ? "Find the stray" : answer.right ? "Spotted" : tapped === null ? "Out of time" : "Not that one"}
        score={sumPoints(results)}
        timer={!answer ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <div className={k.duo}>
        <div className={k.fit}>
          <div className={`${k.stage} ${s.arena}`} data-done={answer ? (answer.right ? "right" : "wrong") : undefined} data-flow={r.flow}>
            <Sea spin={r.flow === "swirl" ? r.spin : null} />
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
                  {answer && i === r.stray && (
                    <g className={s.halo}>
                      <circle r="13.5" />
                      <circle r="9.6" />
                    </g>
                  )}
                  <g className={s.body} style={{ "--d": `${i * 14}ms` } as CSSProperties}>
                    <Dart />
                  </g>
                </g>
              ))}
            </svg>
            {fx && (
              <>
                {answer?.right && <Burst x={fx.x} y={fx.y} color="#ffc531" />}
                <FloatGain x={Math.min(76, Math.max(24, fx.x))} y={Math.max(12, fx.y)} text={fx.text} tone={answer?.right ? "good" : "bad"} />
              </>
            )}
          </div>
        </div>
        <Beside
          alone
          streak={streakOf(results, (x) => x.right)}
          hint={<>They all swim together, except one. Tap the one that doesn&apos;t fit. One tap per shoal.</>}
          result={res && <PointsLine points={res.points} parts={["100 spotted", `${res.speed} speed`]} multiplier={res.mult} missText={`The ringed one ${KIND_TEXT[r.kind]}`} />}
        />
      </div>
    </div>
  );
}
