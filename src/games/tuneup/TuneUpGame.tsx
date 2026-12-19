"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { chime, type Drone, drone, freqOf, unlockAudio } from "@/games/kit/audio";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, centsAt, createRounds, DIAL, ROUND_MS, ROUNDS, scoreAnswer, verdict } from "./logic";
import s from "./TuneUp.module.css";

type Phase = "ready" | "ref" | "tune" | "reveal";
const REF_ALONE_MS = 1500;

export function TuneUpGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [dial, setDial] = useState(0);
  const [solo, setSolo] = useState(false);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const refDrone = useRef<Drone | null>(null);
  const myDrone = useRef<Drone | null>(null);
  const dialRef = useRef(0);
  const tuneAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const drag = useRef<{ x: number; y: number; v: number } | null>(null);
  const r = rounds[index]!;

  const stopAll = () => {
    refDrone.current?.stop();
    myDrone.current?.stop();
    refDrone.current = null;
    myDrone.current = null;
  };
  useEffect(() => stopAll, []);

  const begin = useCallback(
    async (k: number) => {
      const round = rounds[k]!;
      await unlockAudio();
      stopAll();
      dialRef.current = 0;
      setDial(0);
      setSolo(false);
      setPhase("ref");
      refDrone.current = drone(freqOf(round.base), { type: round.wave, gain: round.wave === "triangle" ? 0.26 : 0.3 });
      window.setTimeout(() => {
        myDrone.current = drone(freqOf(round.base + centsAt(round, 0) / 100), { type: "sine", gain: 0.3 });
        tuneAt.current = performance.now();
        setPhase("tune");
      }, REF_ALONE_MS);
    },
    [rounds],
  );

  const setTo = useCallback(
    (v: number) => {
      const c = Math.max(-DIAL, Math.min(DIAL, Math.round(v)));
      dialRef.current = c;
      setDial(c);
      myDrone.current?.setFreq(freqOf(r.base + centsAt(r, c) / 100));
    },
    [r],
  );

  const lock = useCallback(() => {
    if (phase !== "tune") return;
    const cents = centsAt(r, dialRef.current);
    const a = scoreAnswer(cents, performance.now() - tuneAt.current, streakOf(answersRef.current, (x) => Math.abs(x.cents) <= 10));
    answersRef.current = [...answersRef.current, a];
    setAnswers(answersRef.current);
    stopAll();
    window.setTimeout(() => chime(a.points > 0), 120);
    setPhase("reveal");
  }, [phase, r]);
  const lockRef = useRef(lock);
  lockRef.current = lock;

  useEffect(() => {
    if (phase !== "tune") return;
    const id = window.setTimeout(() => lockRef.current(), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [phase, index]);

  useEffect(() => {
    myDrone.current?.setLevel(solo ? 0.0001 : 0.3);
  }, [solo]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      setIndex(index + 1);
      void begin(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, begin, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "tune") {
        if (e.key === "Enter") lock();
        else if ((e.target as HTMLElement)?.tagName !== "INPUT") {
          if (e.key === "ArrowUp" || e.key === "ArrowRight") setTo(dialRef.current + (e.shiftKey ? 10 : 1));
          if (e.key === "ArrowDown" || e.key === "ArrowLeft") setTo(dialRef.current - (e.shiftKey ? 10 : 1));
        }
      } else if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, lock, next, setTo]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const live = phase === "tune";
  const angle = (dial / DIAL) * 150;

  return (
    <div className={s.game} data-nofx>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "ready" ? (
            "Sound on, then tap to start"
          ) : phase === "ref" ? (
            "Listen to the reference"
          ) : phase === "tune" ? (
            "Turn until the wobble stops"
          ) : a && a.points > 0 ? (
            <PointsLine points={a.points} parts={[`${a.accuracy} accuracy`, `${a.speed} speed`]} multiplier={a.multiplier} silent />
          ) : (
            <span className={s.bad}>Too far off · +0</span>
          )
        }
        score={sumPoints(answers)}
        timer={live ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <div className={s.stage} data-testid="tuneup-stage" data-phase={phase} data-answer={-r.start} data-wave={r.wave}>
        {phase === "ready" ? (
          <button
            type="button"
            className={s.start}
            onClick={() => {
              gameStart.current = performance.now();
              void begin(0);
            }}
          >
            Tap to listen
            <small>Headphones help</small>
          </button>
        ) : (
          <>
            <div className={s.waves} data-on={phase === "ref" || live || undefined} aria-hidden>
              <span />
              <span />
              <span />
            </div>
            <div
              className={s.knob}
              data-live={live || undefined}
              style={{ ["--a" as string]: `${angle}deg` }}
              onPointerDown={(e) => {
                if (!live) return;
                (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
                drag.current = { x: e.clientX, y: e.clientY, v: dialRef.current };
              }}
              onPointerMove={(e) => {
                const d = drag.current;
                if (!d || !live) return;
                setTo(d.v + (e.clientX - d.x - (e.clientY - d.y)) * 1.2);
              }}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}
              aria-hidden
            >
              <span className={s.cap}>
                <span className={s.mark} />
              </span>
            </div>
            {a && (
              <div className={s.result}>
                <span className={s.verdict}>{verdict(a.cents)}</span>
                <span className={s.cents}>
                  {Math.abs(Math.round(a.cents)) === 0 ? "0 cents off" : `${Math.abs(Math.round(a.cents))} cents ${a.cents > 0 ? "sharp" : "flat"}`}
                </span>
                <div className={s.meter} aria-hidden>
                  <span className={s.zero} />
                  <span className={s.you} style={{ left: `${50 + Math.max(-50, Math.min(50, a.cents / 1.2))}%` }} />
                </div>
              </div>
            )}
          </>
        )}
      </div>
      <div className={s.controls}>
        <button type="button" className={s.fine} onClick={() => setTo(dial - 2)} disabled={!live} aria-label="Lower a little">
          −
        </button>
        <input
          className={s.slider}
          type="range"
          min={-DIAL}
          max={DIAL}
          step={1}
          value={dial}
          disabled={!live}
          onChange={(e) => setTo(Number(e.target.value))}
          aria-label="Tune your note"
          aria-valuetext="Tuning dial"
        />
        <button type="button" className={s.fine} onClick={() => setTo(dial + 2)} disabled={!live} aria-label="Raise a little">
          +
        </button>
      </div>
      <div className={s.actions}>
        {phase === "reveal" ? (
          <button type="button" className={s.primary} onClick={next} ref={focusNoScroll}>
            {index + 1 < ROUNDS ? "Next note" : "See results"}
          </button>
        ) : (
          <>
            <button
              type="button"
              className={s.ghost}
              disabled={!live}
              onPointerDown={() => setSolo(true)}
              onPointerUp={() => setSolo(false)}
              onPointerLeave={() => setSolo(false)}
              onKeyDown={(e) => e.key === " " && setSolo(true)}
              onKeyUp={(e) => e.key === " " && setSolo(false)}
            >
              {solo ? "Reference only…" : "Hold: reference only"}
            </button>
            <button type="button" className={s.primary} onClick={lock} disabled={!live}>
              Lock in
            </button>
          </>
        )}
      </div>
      <p className={s.hint}>{r.wave === "triangle" ? "The reference now has a brighter sound. Match the pitch, not the colour." : "Drag the dial, use the slider, or the arrow keys (Shift for bigger steps). Enter locks in."}</p>
    </div>
  );
}
