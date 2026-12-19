"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { click, unlockAudio } from "@/games/kit/audio";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { COUNT_IN, createRounds, periodMs, type RoundResult, ROUNDS, scoreRound, TAP_BEATS, verdict, ZERO_MS } from "./logic";
import s from "./Tempo.module.css";

type Phase = "ready" | "count" | "tap" | "result";

export function TempoGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [results, setResults] = useState<RoundResult[]>([]);
  const [pulse, setPulse] = useState<{ n: number; beat: number } | null>(null);
  const [taps, setTaps] = useState<number[]>([]);
  const [ripple, setRipple] = useState(0);
  const beatsRef = useRef<number[]>([]);
  const tapsRef = useRef<number[]>([]);
  const timers = useRef<number[]>([]);
  const resultsRef = useRef<RoundResult[]>([]);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const round = rounds[index]!;
  const period = periodMs(round.bpm);

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  const startRound = useCallback(async () => {
    if (phase !== "ready") return;
    if (!gameStart.current) gameStart.current = performance.now();
    const c = await unlockAudio();
    const lead = 450;
    let firstBeat: number;
    if (c) {
      // Map the audio clock onto performance.now(), including the device's output delay,
      // so beat times are when you actually hear them.
      const latency = (c.outputLatency || c.baseLatency || 0) * 1000;
      const offset = performance.now() - c.currentTime * 1000;
      const t0 = c.currentTime + lead / 1000;
      for (let k = 0; k < COUNT_IN; k++) click({ at: t0 + (k * period) / 1000, accent: k === 0 });
      firstBeat = t0 * 1000 + offset + latency;
    } else firstBeat = performance.now() + lead;

    beatsRef.current = Array.from({ length: TAP_BEATS }, (_, i) => firstBeat + (COUNT_IN + i) * period);
    tapsRef.current = [];
    setTaps([]);
    setPhase("count");
    const now = performance.now();
    for (let k = 0; k < COUNT_IN; k++) {
      timers.current.push(window.setTimeout(() => setPulse({ n: Date.now(), beat: k }), firstBeat + k * period - now));
    }
    timers.current.push(window.setTimeout(() => setPhase("tap"), firstBeat + (COUNT_IN - 0.5) * period - now));
    const end = beatsRef.current[TAP_BEATS - 1]! + period * 0.6;
    timers.current.push(
      window.setTimeout(() => {
        const r = scoreRound(beatsRef.current, tapsRef.current, period);
        resultsRef.current = [...resultsRef.current, r];
        setResults(resultsRef.current);
        setPhase("result");
      }, end - now),
    );
  }, [phase, period]);

  const tap = useCallback(
    (at: number) => {
      if (phase === "ready") return void startRound();
      if (phase !== "tap" && phase !== "count") return;
      setRipple((r) => r + 1);
      if (phase === "tap") {
        tapsRef.current = [...tapsRef.current, at];
        setTaps(tapsRef.current);
      }
    },
    [phase, startRound],
  );

  const next = useCallback(() => {
    clearTimers();
    if (index + 1 < ROUNDS) {
      setIndex(index + 1);
      setPhase("ready");
      setPulse(null);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({
      score: sumPoints(all),
      rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
      durationMs: Math.round(performance.now() - gameStart.current),
    });
  }, [index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.key !== "Enter") return;
      if (e.repeat) return;
      e.preventDefault();
      if (phase === "result") next();
      else tap(e.timeStamp || performance.now());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, tap, next]);

  const res = phase === "result" ? results[index] : undefined;
  const hits = taps.length;

  return (
    <div className={s.game} data-nofx>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          res ? (
            <PointsLine points={res.points} parts={[`${res.beats.filter((b) => b.points === 100).length} perfect beats`]} multiplier={1} missText="+0 · no beats" />
          ) : phase === "tap" ? (
            "Keep the beat going"
          ) : phase === "count" ? (
            "Listen…"
          ) : (
            `${round.bpm} BPM`
          )
        }
        score={sumPoints(results)}
        timer={null}
      />

      <button
        type="button"
        className={s.pad}
        data-phase={phase}
        onPointerDown={(e) => {
          e.preventDefault();
          tap(e.timeStamp || performance.now());
        }}
        disabled={phase === "result"}
        aria-label={phase === "ready" ? "Start the count-in" : "Tap the beat"}
        data-testid="tempo-pad"
      >
        {pulse && phase === "count" && <span key={pulse.n} className={s.pulse} data-accent={pulse.beat === 0 || undefined} />}
        <span key={ripple} className={ripple ? s.ripple : undefined} />
        <span className={s.core}>
          {phase === "ready" && (
            <>
              <span className={s.big}>Tap to start</span>
              <span className={s.small}>{index === 0 ? "Sound on. Four clicks, then keep going in silence." : `${round.bpm} BPM · four clicks, then silence`}</span>
            </>
          )}
          {phase === "count" && <span className={`${s.count} num`}>{pulse ? pulse.beat + 1 : ""}</span>}
          {phase === "tap" && (
            <>
              <span className={s.big}>Tap</span>
              <span className={s.small}>Same tempo, no clicks</span>
            </>
          )}
          {phase === "result" && res && <span className={s.big}>{verdict(res)}</span>}
        </span>
      </button>

      <div className={s.track} aria-label={res ? "Your taps against the beat" : undefined} data-testid="tempo-track">
        {Array.from({ length: TAP_BEATS }, (_, i) => {
          const b = res?.beats[i];
          const shift = b && b.err !== null ? Math.max(-1, Math.min(1, b.err / ZERO_MS)) : 0;
          const tone = !b ? undefined : b.err === null ? "miss" : b.points >= 90 ? "good" : b.points >= 50 ? "ok" : "off";
          return (
            <span key={i} className={s.slot} data-filled={(!res && i < hits) || undefined}>
              <span className={s.line} />
              {b && b.err !== null && <span className={s.dot} data-tone={tone} style={{ left: `${50 + shift * 46}%`, animationDelay: `${i * 70}ms` }} />}
              {b && b.err === null && <span className={s.missMark} style={{ animationDelay: `${i * 70}ms` }}>×</span>}
            </span>
          );
        })}
      </div>

      <div className={s.footer}>
        <span className={s.hint}>
          {res
            ? res.meanErr === null
              ? "Tap in the silence, on every beat."
              : `Average ${Math.round(res.meanAbs!)} ms off · ${Math.abs(res.meanErr) < 8 ? "centred on the beat" : res.meanErr < 0 ? `${Math.round(-res.meanErr)} ms early on average` : `${Math.round(res.meanErr)} ms late on average`}`
            : "Space works too. Left of the line is early, right is late."}
        </span>
        {phase === "result" && (
          <button type="button" className={s.next} onClick={next} ref={focusNoScroll}>
            {index + 1 < ROUNDS ? "Next tempo" : "See results"} →
          </button>
        )}
      </div>
    </div>
  );
}
