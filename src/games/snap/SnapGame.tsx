"use client";

import { Spark } from "@/games/kit/Juice";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps } from "@/platform/types";
import { createTargets, FH, FW, type Hit, LIFE_MS, scoreHit, TARGETS, targetAt } from "./logic";
import s from "./Snap.module.css";

interface Ripple {
  id: number;
  x: number;
  y: number;
  kind: "hit" | "miss";
}

export function SnapGame({ seed, onFinish }: GameViewProps) {
  const targets = useMemo(() => createTargets(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Hit[]>([]);
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const [misclicks, setMisclicks] = useState(0);
  const [live, setLive] = useState(false);
  const fieldRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef<HTMLButtonElement>(null);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const resultsRef = useRef<Hit[]>([]);
  const broke = useRef(false);
  const finished = useRef(false);
  const rid = useRef(0);
  const t = targets[Math.min(index, TARGETS - 1)]!;
  const done = index >= TARGETS;

  const ripple = (x: number, y: number, kind: Ripple["kind"]) => {
    const id = ++rid.current;
    setRipples((r) => [...r.slice(-6), { id, x, y, kind }]);
    window.setTimeout(() => setRipples((r) => r.filter((q) => q.id !== id)), 600);
  };

  const record = useCallback(
    (ms: number | null) => {
      const streak = broke.current ? 0 : streakOf(resultsRef.current, (h) => h.ms !== null);
      broke.current = false;
      resultsRef.current = [...resultsRef.current, scoreHit(ms, streak)];
      setResults(resultsRef.current);
      setLive(false);
      setIndex((i) => i + 1);
    },
    [],
  );

  // Show each target after a short beat; move it if it drifts; time it out.
  useEffect(() => {
    if (done) return;
    if (!gameStart.current) gameStart.current = performance.now();
    const gap = index === 0 ? 500 : 260;
    let raf = 0;
    const show = window.setTimeout(() => {
      shownAt.current = performance.now();
      setLive(true);
      const loop = (now: number) => {
        const el = now - shownAt.current;
        if (el >= LIFE_MS) return record(null);
        const [x, y] = targetAt(t, el);
        const b = targetRef.current;
        if (b) {
          b.style.left = `${(x / FW) * 100}%`;
          b.style.top = `${(y / FH) * 100}%`;
          b.style.setProperty("--life", String(1 - el / LIFE_MS));
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }, gap);
    return () => {
      window.clearTimeout(show);
      cancelAnimationFrame(raf);
    };
  }, [index, done, t, record]);

  useEffect(() => {
    if (!done || finished.current) return;
    const id = window.setTimeout(() => {
      finished.current = true;
      const all = resultsRef.current;
      onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
    }, 900);
    return () => window.clearTimeout(id);
  }, [done, onFinish]);

  const local = (e: React.PointerEvent) => {
    const r = fieldRef.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100] as const;
  };

  const hits = results.filter((h) => h.ms !== null);
  const last = results[results.length - 1];
  const avg = hits.length ? Math.round(hits.reduce((a, h) => a + h.ms!, 0) / hits.length) : null;

  return (
    <div className={s.game}>
      <GameHud
        round={Math.min(index + 1, TARGETS)}
        rounds={TARGETS}
        label="Target"
        prompt={last ? <PointsLine points={last.points} parts={[`50 hit`, `${last.speed} speed`]} multiplier={last.mult} missText="Gone!" /> : "Hit each one fast"}
        score={sumPoints(results)}
        timer={null}
      />
      <div
        ref={fieldRef}
        className={s.field}
        data-testid="snap-field"
        onPointerDown={(e) => {
          if (!live) return;
          const [x, y] = local(e);
          broke.current = true;
          setMisclicks((m) => m + 1);
          ripple(x, y, "miss");
        }}
      >
        {!done && live && (
          <button
            ref={targetRef}
            key={index}
            type="button"
            className={s.target}
            data-moving={t.vx !== 0 || undefined}
            data-testid="snap-target"
            aria-label="Target"
            style={{ left: `${(t.x / FW) * 100}%`, top: `${(t.y / FH) * 100}%`, width: `${((t.r * 2) / FW) * 100}%` }}
            onPointerDown={(e) => {
              e.stopPropagation();
              const [x, y] = local(e);
              ripple(x, y, "hit");
              record(performance.now() - shownAt.current);
            }}
          >
            <span className={s.ring} />
          </button>
        )}
        {ripples.map((r) => (
          <Fragment key={r.id}>
            <span className={s.ripple} data-kind={r.kind} style={{ left: `${r.x}%`, top: `${r.y}%` }} />
            {r.kind === "hit" && (
              <span style={{ position: "absolute", left: `${r.x}%`, top: `${r.y}%`, width: 0, height: 0, pointerEvents: "none" }}>
                <Spark tone="accent" sparks={10} spread={56} />
              </span>
            )}
          </Fragment>
        ))}
        {done && (
          <div className={s.done}>
            <span className="eyebrow">Average</span>
            <span className={`${s.avg} num`}>{avg === null ? "–" : `${avg} ms`}</span>
            <span className={s.sub}>
              {hits.length} / {TARGETS} hit · {misclicks} stray tap{misclicks === 1 ? "" : "s"}
            </span>
          </div>
        )}
      </div>
      <p className={s.hint}>Stray taps break your combo. The last eight targets drift.</p>
    </div>
  );
}
