"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { FloatText, Sparks } from "@/games/kit/ReactionFx";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import a from "@/games/kit/ArcadeField.module.css";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps } from "@/platform/types";
import { createTargets, FH, FW, type Hit, LIFE_MS, scoreHit, TARGETS, targetAt } from "./logic";
import { Booth } from "./Booth";
import s from "./Snap.module.css";

interface Mark {
  id: number;
  x: number;
  y: number;
  kind: "hit" | "stray" | "gone";
  /** the target's width in % of the field, for the pieces it leaves */
  size: number;
  text: string;
}

const PORTRAIT = "(max-aspect-ratio: 1 / 1)";
/** Upright screens turn the field on its end: the same targets and the same distances, only much bigger under a finger. */
function usePortrait(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(PORTRAIT);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(PORTRAIT).matches,
    () => false,
  );
}

/** The cover's bullseye. */
function Bullseye() {
  return (
    <svg viewBox="-52 -52 104 108" aria-hidden>
      <circle cy="5" r="48" fill="#8c0f2c" />
      <circle r="48" fill="url(#snap-red)" />
      <circle r="47" fill="none" stroke="#ffb0a4" strokeWidth="2" />
      <circle r="33" fill="#fff" />
      <circle r="33" fill="none" stroke="#c9dcf0" strokeWidth="2" />
      <circle r="18" fill="url(#snap-red)" />
      <circle r="6.5" fill="#fff" />
      <path d="M-30,-27 A40,40 0 0 1 -4,-40" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.85" />
    </svg>
  );
}

export function SnapGame({ seed, onFinish }: GameViewProps) {
  const targets = useMemo(() => createTargets(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Hit[]>([]);
  const [marks, setMarks] = useState<Mark[]>([]);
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

  const portrait = usePortrait();
  /** From the field's own 100 x 62 units to % of it on screen, whichever way up it is. */
  const place = useCallback((x: number, y: number) => (portrait ? { x: (y / FH) * 100, y: (x / FW) * 100 } : { x: (x / FW) * 100, y: (y / FH) * 100 }), [portrait]);
  const sizeOf = (r: number) => ((r * 2) / (portrait ? FH : FW)) * 100;

  const mark = useCallback((m: Omit<Mark, "id">) => {
    const id = ++rid.current;
    setMarks((list) => [...list.slice(-6), { ...m, id }]);
    window.setTimeout(() => setMarks((list) => list.filter((q) => q.id !== id)), 900);
  }, []);

  const record = useCallback((ms: number | null) => {
    const streak = broke.current ? 0 : streakOf(resultsRef.current, (h) => h.ms !== null);
    broke.current = false;
    const hit = scoreHit(ms, streak);
    resultsRef.current = [...resultsRef.current, hit];
    setResults(resultsRef.current);
    setLive(false);
    setIndex((i) => i + 1);
    return hit;
  }, []);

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
        const at = place(...targetAt(t, Math.min(el, LIFE_MS)));
        if (el >= LIFE_MS) {
          mark({ ...at, kind: "gone", size: 0, text: "gone" });
          record(null);
          return;
        }
        const b = targetRef.current;
        if (b) {
          b.style.setProperty("--x", at.x.toFixed(2));
          b.style.setProperty("--y", at.y.toFixed(2));
          b.style.setProperty("--life", (1 - el / LIFE_MS).toFixed(3));
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }, gap);
    return () => {
      window.clearTimeout(show);
      cancelAnimationFrame(raf);
    };
  }, [index, done, t, record, mark, place]);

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
      />
      <div className={a.room}>
        {/* The booth takes the whole room; the targets keep to the field in its middle, which has the same shape on every screen. */}
        <div className={`${k.stage} ${a.field} ${a.world} ${s.booth}`} style={{ "--ratio": portrait ? FH / FW : FW / FH } as CSSProperties}>
          <Booth />
          <div
            ref={fieldRef}
            className={`${a.inner} ${s.field}`}
            data-testid="snap-field"
            onPointerDown={(e) => {
              if (!live) return;
              const [x, y] = local(e);
              broke.current = true;
              setMisclicks((m) => m + 1);
              mark({ x, y, kind: "stray", size: 0, text: "stray" });
            }}
          >
            <svg width="0" height="0" className={s.paints} aria-hidden>
              <defs>
                <radialGradient id="snap-red" cx="36%" cy="28%" r="82%">
                  <stop offset="0" stopColor="#ff8d78" />
                  <stop offset="0.5" stopColor="#f23a4a" />
                  <stop offset="1" stopColor="#c5163a" />
                </radialGradient>
              </defs>
            </svg>
            {!done && live && (
              <button
                ref={targetRef}
                key={index}
                type="button"
                className={s.target}
                data-moving={t.vx !== 0 || undefined}
                data-testid="snap-target"
                aria-label="Target"
                style={{ "--x": place(t.x, t.y).x, "--y": place(t.x, t.y).y, width: `${sizeOf(t.r)}%` } as CSSProperties}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  const at = place(...targetAt(t, performance.now() - shownAt.current));
                  const hit = record(performance.now() - shownAt.current);
                  mark({ ...at, kind: "hit", size: sizeOf(t.r), text: `+${hit.points}` });
                }}
              >
                <span className={s.ring} />
                <span className={s.eye}>
                  <Bullseye />
                </span>
              </button>
            )}
            {marks.map((m) =>
              m.kind === "hit" ? (
                <span key={m.id} aria-hidden>
                  <span className={s.shot} style={{ left: `${m.x}%`, top: `${m.y}%`, width: `${m.size}%` }}>
                    <span className={s.star} />
                    <span className={s.broken}>
                      <Bullseye />
                    </span>
                    <span className={s.broken} data-right>
                      <Bullseye />
                    </span>
                  </span>
                  <Sparks x={m.x} y={m.y} color="#ffcb3d" count={14} spread={92} />
                  <FloatText x={m.x} y={m.y - 5} text={m.text} tone="gold" />
                </span>
              ) : (
                <span key={m.id} aria-hidden>
                  <span className={s.dud} data-kind={m.kind} style={{ left: `${m.x}%`, top: `${m.y}%` }} />
                  <FloatText x={m.x} y={m.y - 3} text={m.text} tone="bad" />
                </span>
              ),
            )}
            {done && (
              <div className={s.done}>
                <span className={s.label}>Average</span>
                <span className={`${s.avg} num`}>{avg === null ? "–" : `${avg} ms`}</span>
                <span className={s.sub}>
                  {hits.length} / {TARGETS} hit · {misclicks} stray tap{misclicks === 1 ? "" : "s"}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
      <p className={k.hint}>Stray taps break your combo. The last eight targets drift.</p>
    </div>
  );
}
