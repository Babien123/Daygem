"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type HueId, paint } from "@/components/play/palette";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { White } from "@/games/kit/White";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createTargets, type Hit, scoreHit, TARGETS } from "./logic";
import { sfx } from "@/platform/sfx";
import { Reef } from "./Reef";
import s from "./Pop.module.css";

/** Bubbles take turns in these. */
const HUES: HueId[] = ["pink", "ice", "orchid", "orange", "violet"];
const LEAD_IN_MS = 700;
const GAP_MS = 140;

export function PopGame({ seed, onFinish }: GameViewProps) {
  const targets = useMemo(() => createTargets(seed), [seed]);
  const [index, setIndex] = useState(-1);
  const [hits, setHits] = useState<Hit[]>([]);
  const [bursts, burst] = useBursts();
  const [misclicks, setMisclicks] = useState(0);
  const [comboBroken, setComboBroken] = useState(0);
  const hitsRef = useRef<Hit[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const target = index >= 0 ? targets[index] : undefined;

  useEffect(() => {
    scrollGameIntoView(rootRef.current);
    gameStart.current = performance.now();
    const id = window.setTimeout(() => setIndex(0), LEAD_IN_MS);
    return () => window.clearTimeout(id);
  }, []);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const all = hitsRef.current;
    onFinish({ perfect: all.every((a) => a.hit),
      score: sumPoints(all),
      rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
      durationMs: Math.round(performance.now() - gameStart.current),
    });
  }, [onFinish]);

  const advance = useCallback(
    (hit: Hit, t: { x: number; y: number }) => {
      hitsRef.current = [...hitsRef.current, hit];
      setHits(hitsRef.current);
      if (hit.hit) sfx.pop();
      else sfx.wrong();
      if (hit.hit) burst({ x: t.x, y: t.y, tone: hit.multiplier >= 1.5 ? "great" : "accent", label: `+${hit.points}`, sparks: 12, spread: 62 });
      else burst({ x: t.x, y: t.y, tone: "bad", label: "Missed", sparks: 0 });
      const nextIndex = hitsRef.current.length;
      setIndex(-1);
      window.setTimeout(() => {
        if (nextIndex >= TARGETS) finish();
        else setIndex(nextIndex);
      }, nextIndex >= TARGETS ? 900 : GAP_MS);
    },
    [finish, burst],
  );

  // A new target starts its clock; if it shrinks away, that's a miss.
  useEffect(() => {
    if (!target) return;
    shownAt.current = performance.now();
    const id = window.setTimeout(() => advance(scoreHit(target, null, 0), target), target.lifeMs);
    return () => window.clearTimeout(id);
  }, [target, advance]);

  // Streak counts hits since the last miss or stray click.
  const streak = (() => {
    const tail = hits.slice(comboBroken);
    return streakOf(tail, (h) => h.hit);
  })();

  const hitTarget = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!target) return;
    const ms = performance.now() - shownAt.current;
    advance(scoreHit(target, ms, streak), target);
  };

  const strayClick = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!target) return;
    const box = e.currentTarget.getBoundingClientRect();
    burst({ x: ((e.clientX - box.left) / box.width) * 100, y: ((e.clientY - box.top) / box.height) * 100, tone: "bad", label: "✕", sparks: 0 });
    setMisclicks((m) => m + 1);
    sfx.back();
    setComboBroken(hitsRef.current.length);
  };

  const landed = hits.filter((h) => h.hit);
  const avg = landed.length ? Math.round(landed.reduce((a, h) => a + (h.ms ?? 0), 0) / landed.length) : null;
  const done = hits.length;

  return (
    <div className={s.game} ref={rootRef}>
      <GameHud
        round={Math.min(done + 1, TARGETS)}
        rounds={TARGETS}
        label="Target"
        prompt={index === -1 && done === 0 ? "Get ready…" : done >= TARGETS ? "Done" : "Hit it before it's gone"}
        score={sumPoints(hits)}
      />
      <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
      <div
        className={`${k.stage} ${s.board}`}
        data-heat={streak >= 6 || undefined}
        data-testid="pop-board"
        onPointerDown={(e) => {
          e.preventDefault();
          strayClick(e);
        }}
      >
        <Reef />
        {misclicks > 0 && <span key={`m${misclicks}`} className={s.stray} aria-hidden />}
        {target && (
          <button
            key={target.index}
            type="button"
            className={s.target}
            data-testid="pop-target"
            aria-label={`Target ${target.index + 1}`}
            onPointerDown={hitTarget}
            style={{
              ...paint(HUES[target.index % HUES.length]!),
              left: `${target.x}%`,
              top: `${target.y}%`,
              ["--size" as string]: target.r * 2,
              animationDuration: `${target.lifeMs}ms`,
            }}
          >
            <span className={s.halo} />
            <svg className={s.timer} viewBox="0 0 100 100" aria-hidden>
              <circle cx="50" cy="50" r="46" pathLength="100" style={{ animationDuration: `${target.lifeMs}ms` }} />
            </svg>
            <span className={s.bubble}>
              <White className={s.shine} />
            </span>
          </button>
        )}
        <Bursts bursts={bursts} />
      </div>
      <div className={s.stats}>
        <span className={k.chip}>
          <b>{landed.length}</b> / {done} hit
        </span>
        <span className={k.chip}>
          <b>{avg === null ? "–" : avg}</b> ms on average
        </span>
        {misclicks > 0 && (
          <span className={k.chip}>
            <b>{misclicks}</b> stray
          </span>
        )}
      </div>
    </div>
  );
}
