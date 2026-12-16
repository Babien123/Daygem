"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { averageMs, createTries, early, MISS_MS, scoreTap, TRIES, type TryResult } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Flinch.module.css";

type Phase = "red" | "green" | "result";
/** Extra red time at the start of each try, on top of the seeded wait. */
const READY_MS = 600;
const RESULT_MS = 1300;

export function FlinchGame({ seed, onFinish }: GameViewProps) {
  const tries = useMemo(() => createTries(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("red");
  const phaseRef = useRef<Phase>("red");
  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };
  const [results, setResults] = useState<TryResult[]>([]);
  const resultsRef = useRef<TryResult[]>([]);
  const greenAt = useRef(0);
  const timers = useRef<number[]>([]);
  const gameStart = useRef(0);
  const finished = useRef(false);

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };
  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));

  const settle = useCallback((r: TryResult) => {
    clearTimers();
    if (r.points > 0) sfx.correct(Math.round(r.quality * 5));
    else sfx.wrong();
    resultsRef.current = [...resultsRef.current, r];
    setResults(resultsRef.current);
    go("result");
  }, []);

  // One try: ready → red → green → miss timeout.
  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    const t = tries[index]!;
    // Red from the very first frame of the try: no colour change until green,
    // so nothing on screen invites a reflex tap (playtest feedback).
    go("red");
    later(READY_MS + t.waitMs, () => {
      go("green");
      sfx.pop();
      // Start the clock when green is actually on screen.
      requestAnimationFrame(() => {
        greenAt.current = performance.now();
      });
      later(MISS_MS, () => phaseRef.current === "green" && settle(scoreTap(null)));
    });
    return clearTimers;
  }, [index, tries, settle]);

  // After a result, the next try or the end.
  useEffect(() => {
    if (phase !== "result") return;
    const id = window.setTimeout(() => {
      if (index + 1 < TRIES) setIndex(index + 1);
      else if (!finished.current) {
        finished.current = true;
        const all = resultsRef.current;
        onFinish({
          score: sumPoints(all),
          rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
          durationMs: Math.round(performance.now() - gameStart.current),
        });
      }
    }, RESULT_MS);
    return () => window.clearTimeout(id);
  }, [phase, index, onFinish]);

  const press = useCallback(() => {
    const p = phaseRef.current;
    if (p === "red") settle(early());
    else if (p === "green") settle(scoreTap(Math.round(performance.now() - greenAt.current)));
  }, [settle]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (!e.repeat) press();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press]);

  const last = phase === "result" ? results[results.length - 1] : undefined;
  const avg = averageMs(results);

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={TRIES}
        label="Try"
        prompt={phase === "green" ? "Now!" : phase === "result" ? (last?.kind === "hit" ? "Nice" : last?.kind === "early" ? "Too soon" : "Missed it") : "Wait for green"}
        score={sumPoints(results)}
        timer={null}
      />

      <button
        type="button"
        className={s.panel}
        data-phase={phase}
        data-kind={last?.kind}
        onPointerDown={(e) => {
          e.preventDefault();
          press();
        }}
        aria-label="Reaction panel"
        data-testid="flinch-panel"
      >
        <span className={s.inner} key={`${index}-${phase}`}>
          {phase === "red" && (
            <>
              <span className={s.big}>Wait…</span>
              <span className={s.small}>{`Try ${index + 1} of ${TRIES} · tap the moment it turns green`}</span>
            </>
          )}
          {phase === "green" && <span className={s.huge}>Tap!</span>}
          {phase === "result" && last && (
            <>
              {last.kind === "hit" ? (
                <span className={`${s.huge} num`}>
                  {last.ms}
                  <span className={s.unit}>ms</span>
                </span>
              ) : (
                <span className={s.big}>{last.kind === "early" ? "Too soon" : "Too slow"}</span>
              )}
              <span className={s.small}>{last.kind === "hit" ? `+${last.points} points` : "+0 points"}</span>
            </>
          )}
        </span>
      </button>

      <div className={s.chips} aria-label="Your tries">
        {Array.from({ length: TRIES }, (_, i) => {
          const r = results[i];
          return (
            <span key={i} className={s.chip} data-kind={r?.kind} data-current={i === index && !r}>
              <span className="num">{r ? (r.kind === "hit" ? `${r.ms}` : r.kind === "early" ? "early" : "miss") : "–"}</span>
            </span>
          );
        })}
        <span className={s.avg}>
          avg <span className="num">{avg === null ? "–" : `${avg} ms`}</span>
        </span>
      </div>
    </div>
  );
}
