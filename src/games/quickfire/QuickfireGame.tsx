"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { ComboMeter, Spark } from "@/games/kit/Juice";
import { SprintClock, SprintEnd, useSprint } from "@/games/kit/numbersKit";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { sfx } from "@/platform/sfx";
import { type Call, createSums, scoreCall, type Sum, TIME_BY } from "./logic";
import s from "./Quickfire.module.css";

const Face = ({ sum }: { sum: Sum }) => (
  <>
    <span className={s.text}>{sum.text}</span>
    <span className={s.ans}>
      <i>=</i> {sum.shown}
      <em>?</em>
    </span>
  </>
);

export function QuickfireGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const sums = useMemo(() => createSums(seed, 120, difficulty), [seed, difficulty]);
  const TIME_MS = TIME_BY[difficulty];
  const [i, setI] = useState(0);
  const [calls, setCalls] = useState<Call[]>([]);
  const [over, setOver] = useState(false);
  /** The card that was just called: it flies off to the side you sent it. */
  const [gone, setGone] = useState<{ sum: Sum; said: boolean; ok: boolean; n: number; pts: number } | null>(null);
  const callsRef = useRef<Call[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const sum = sums[Math.min(i, sums.length - 1)]!;

  const sprint = useSprint(TIME_MS, () => setOver(true));

  useEffect(() => {
    gameStart.current = performance.now();
    shownAt.current = performance.now();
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
      setGone({ sum, said: saidTrue, ok: c.right, n: callsRef.current.length, pts: c.points });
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

  const button = (yes: boolean) => (
    <button
      type="button"
      className={`${k.option} ${s.btn}`}
      data-kind={yes ? "yes" : "no"}
      onPointerDown={(e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        e.preventDefault();
        call(yes);
      }}
      onClick={(e) => e.detail === 0 && call(yes)}
      disabled={over}
    >
      <svg viewBox="0 0 60 60" aria-hidden focusable="false">
        <path d={yes ? "M11 32 24 45 49 17" : "M15 15 45 45M45 15 15 45"} />
      </svg>
      {yes ? "Right" : "Wrong"}
      <span className={k.keycap} aria-hidden>
        {yes ? "←" : "→"}
      </span>
    </button>
  );

  return (
    <div className={s.game}>
      <GameHud round={right} label="Correct" prompt={over ? "Time!" : calls.length === 0 ? "Right or wrong?" : <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />} score={sumPoints(calls)} />
      <SprintClock left={sprint.left} total={TIME_MS} />
      <div className={k.wings}>
        <div className={`${k.stage} ${s.stage}`}>
          <span className={s.wind} aria-hidden>
            {[8, 21, 33, 47, 62, 74, 88].map((y, n) => (
              <span key={y} style={{ top: `${y}%`, ["--n" as string]: n }} />
            ))}
          </span>
          {!over ? (
            <div className={s.deck}>
              <span className={s.under} data-deep aria-hidden />
              <span className={s.under} aria-hidden />
              <div className={`${s.card} num`} key={i} data-testid="quickfire-sum" data-correct={sum.correct}>
                <Face sum={sum} />
              </div>
              {gone && (
                <div className={`${s.card} ${s.gone} num`} key={`g${gone.n}`} data-said={gone.said ? "yes" : "no"} data-ok={gone.ok} aria-hidden>
                  <Face sum={gone.sum} />
                </div>
              )}
              {gone?.ok && <Spark key={`s${gone.n}`} tone={streak >= 5 ? "great" : "good"} sparks={12} spread={130} />}
            </div>
          ) : (
            <SprintEnd facts={[[right, "right"], [calls.length - right, "wrong", calls.length > right ? "bad" : "good"]]} />
          )}
          {gone && !over && (
            <span key={`t${gone.n}`} className={s.toast} data-ok={gone.ok}>
              {gone.ok ? `+${gone.pts}` : `No, it was ${gone.sum.correct ? "right" : "wrong"}`}
            </span>
          )}
          {gone && <span key={`f${gone.n}`} className={s.flash} data-ok={gone.ok} aria-hidden />}
        </div>
        {button(true)}
        {button(false)}
      </div>
      <p className={`${k.hint} ${s.hint}`}>
        20 per right call and up to 40 for speed. Streaks build a combo.<span className={k.keys}> Keys ← and → work too.</span>
      </p>
    </div>
  );
}
