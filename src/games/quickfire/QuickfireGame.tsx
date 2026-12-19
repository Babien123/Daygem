"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { ComboMeter, Spark } from "@/games/kit/Juice";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Call, createSums, scoreCall, TIME_BY } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Quickfire.module.css";

export function QuickfireGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const sums = useMemo(() => createSums(seed, 120, difficulty), [seed, difficulty]);
  const TIME_MS = TIME_BY[difficulty];
  const [i, setI] = useState(0);
  const [calls, setCalls] = useState<Call[]>([]);
  const [left, setLeft] = useState(TIME_MS);
  const [over, setOver] = useState(false);
  const [flash, setFlash] = useState<{ ok: boolean; n: number; pts: number; truth: boolean } | null>(null);
  const callsRef = useRef<Call[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const sum = sums[Math.min(i, sums.length - 1)]!;

  useEffect(() => {
    gameStart.current = performance.now();
    shownAt.current = performance.now();
    const end = performance.now() + TIME_MS;
    let raf = 0;
    const tick = () => {
      const t = end - performance.now();
      setLeft(Math.max(0, t));
      if (t <= 0) {
        sfx.timeUp();
        return setOver(true);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const all = callsRef.current;
      onFinish({ perfect: all.every((a) => a.right) && all.length >= 10,
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }, 1800);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const call = useCallback(
    (saidTrue: boolean) => {
      if (over) return;
      const c = scoreCall(sum, saidTrue, performance.now() - shownAt.current, streakOf(callsRef.current, (x) => x.right));
      callsRef.current = [...callsRef.current, c];
      setCalls(callsRef.current);
      setFlash({ ok: c.right, n: callsRef.current.length, pts: c.points, truth: sum.correct });
      if (c.right) sfx.hit(streakOf(callsRef.current, (x) => x.right));
      else sfx.wrong();
      shownAt.current = performance.now();
      if (i + 1 >= sums.length) setOver(true);
      else setI(i + 1);
    },
    [sum, over, i, sums.length],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "y") call(true);
      if (e.key === "ArrowRight" || e.key.toLowerCase() === "n") call(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [call]);

  const streak = streakOf(calls, (c) => c.right);
  const right = calls.filter((c) => c.right).length;
  const secs = Math.ceil(left / 1000);

  return (
    <div className={s.game}>
      <GameHud round={right} label="Correct" prompt={over ? "Time!" : "Right or wrong?"} score={sumPoints(calls)} timer={null} />
      <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
      <div className={s.clock} data-low={secs <= 8 || undefined}>
        <span className={s.bar} style={{ transform: `scaleX(${left / TIME_MS})` }} />
        <span className={`${s.secs} num`}>{secs}s</span>
      </div>
      <div className={s.stage} key={`f${flash?.n ?? 0}`} data-flash={flash ? (flash.ok ? "ok" : "bad") : undefined}>
        {flash?.ok && <Spark tone={streak >= 5 ? "great" : "good"} sparks={10} spread={80} />}
        {!over ? (
          <div className={`${s.sum} num`} key={i} data-testid="quickfire-sum" data-correct={sum.correct}>
            <span>{sum.text}</span>
            <span className={s.eq}>=</span>
            <span className={s.ans}>{sum.shown}</span>
          </div>
        ) : (
          <span className={s.done}>
            {right} right · {calls.length - right} wrong
          </span>
        )}
        {flash && <span className={s.toast} data-ok={flash.ok}>{flash.ok ? `+${flash.pts}` : `✕ it was ${flash.truth ? "right" : "wrong"}`}</span>}
      </div>
      <div className={s.buttons}>
        <button type="button" className={s.btn} data-kind="yes" onPointerDown={(e) => (e.preventDefault(), call(true))} disabled={over}>
          ✓ Right <span className={s.key}>←</span>
        </button>
        <button type="button" className={s.btn} data-kind="no" onPointerDown={(e) => (e.preventDefault(), call(false))} disabled={over}>
          ✕ Wrong <span className={s.key}>→</span>
        </button>
      </div>
      <p className={s.hint}>20 per right call plus up to 40 for speed, with a combo for streaks. Keys ← and → work too.</p>
    </div>
  );
}
