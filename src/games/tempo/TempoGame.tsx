"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { click, unlockAudio } from "@/games/kit/audio";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import { sound, StartFace } from "@/games/kit/sound-kit";
import k from "@/games/kit/Stage.module.css";
import { fx } from "@/platform/fx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { MusicRoom } from "./MusicRoom";
import { COUNT_IN, createRounds, periodMs, type RoundResult, ROUNDS, scoreRound, TAP_BEATS, verdict, ZERO_MS } from "./logic";
import { Metronome } from "./Metronome";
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
      for (let b = 0; b < COUNT_IN; b++) click({ at: t0 + (b * period) / 1000, accent: b === 0 });
      firstBeat = t0 * 1000 + offset + latency;
    } else firstBeat = performance.now() + lead;

    beatsRef.current = Array.from({ length: TAP_BEATS }, (_, i) => firstBeat + (COUNT_IN + i) * period);
    tapsRef.current = [];
    setTaps([]);
    setPhase("count");
    const now = performance.now();
    for (let b = 0; b < COUNT_IN; b++) {
      timers.current.push(
        window.setTimeout(() => {
          setPulse({ n: Date.now(), beat: b });
          fx("tick", 0.6);
        }, firstBeat + b * period - now),
      );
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
      fx("hit", 0.35);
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
  const perfect = res?.beats.filter((b) => b.points === 100).length ?? 0;
  const hits = phase === "ready" ? 0 : taps.length;
  /*
   * The pendulum swings with the four clicks: it leaves one side on a click and is at the other on the next. Then it comes
   * to rest, because nothing on the screen may give away the silent beats. After that only your own taps move it.
   */
  const swing =
    phase === "count"
      ? !pulse
        ? { lean: -1, ms: 400 }
        : pulse.beat === COUNT_IN - 1
          ? { lean: 0, ms: 380 }
          : { lean: pulse.beat % 2 ? -1 : 1, ms: period }
      : phase === "tap"
        ? { lean: hits ? (hits % 2 ? 1 : -1) : 0, ms: 190 }
        : { lean: 0, ms: 600 };

  return (
    <div className={s.game} data-nofx>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          res ? (
            <PointsLine points={res.points} parts={[perfect === 1 ? "1 perfect beat" : `${perfect} perfect beats`]} multiplier={1} missText="No beats, no points" />
          ) : phase === "tap" ? (
            "Keep the beat going"
          ) : phase === "count" ? (
            "Listen…"
          ) : (
            `${round.bpm} BPM`
          )
        }
        score={sumPoints(results)}
      />

      <div className={k.duo}>
        <button
          type="button"
          className={`${k.stage} ${sound.frame} ${s.pad}`}
          data-phase={phase}
          data-tone={res ? (res.quality >= 0.7 ? "good" : res.quality >= 0.35 ? "near" : "bad") : undefined}
          onPointerDown={(e) => {
            e.preventDefault();
            tap(e.timeStamp || performance.now());
          }}
          disabled={phase === "result"}
          aria-label={phase === "ready" ? "Start the count-in" : "Tap the beat"}
          data-testid="tempo-pad"
        >
          <MusicRoom />
          {pulse && phase === "count" && <span key={pulse.n} className={s.pulse} data-accent={pulse.beat === 0 || undefined} />}
          {phase === "tap" && ripple > 0 && <span key={ripple} className={s.ripple} />}
          <span className={`${s.hold} ${sound.wake}`} data-asleep={phase === "ready" || undefined}>
            <Metronome
              lean={swing.lean}
              ms={swing.ms}
              snap={phase === "tap"}
              lamps={phase === "count" || phase === "ready" ? COUNT_IN : TAP_BEATS}
              lit={phase === "count" ? (pulse ? pulse.beat + 1 : 0) : phase === "tap" ? hits : 0}
              tones={res?.beats.map(toneOf)}
              plate={phase === "count" ? (pulse ? String(pulse.beat + 1) : "") : phase === "tap" ? "Tap" : String(round.bpm)}
            />
          </span>
          {res && <span className={s.stamp}>{verdict(res)}</span>}
          {phase === "ready" && <StartFace title="Tap to start" note={index === 0 ? "Sound on. Four clicks, then keep going in silence." : "Four clicks, then silence"} />}
        </button>

        <div className={s.side}>
          <div className={s.track} aria-label={res ? "Your taps against the beat" : undefined} data-testid="tempo-track">
            {Array.from({ length: TAP_BEATS }, (_, i) => {
              const b = res?.beats[i];
              const shift = b && b.err !== null ? Math.max(-1, Math.min(1, b.err / ZERO_MS)) * 38 : 0;
              return (
                <span key={i} className={s.slot} data-filled={(!res && i < hits) || undefined} data-tone={b ? toneOf(b) : undefined} style={{ "--late": `${i * 70}ms` } as CSSProperties}>
                  {b && b.err !== null && <i className={s.off} style={{ left: `${50 + Math.min(0, shift)}%`, width: `${Math.abs(shift)}%` }} />}
                  <i className={s.line} />
                  {b && b.err !== null && <i className={s.dot} style={{ left: `${50 + shift}%` }} />}
                  {b && b.err === null && (
                    <svg className={s.missed} viewBox="0 0 24 24" aria-label="missed">
                      <path d="M6 6l12 12M18 6l-12 12" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
                    </svg>
                  )}
                </span>
              );
            })}
            {/* What the line in each box means: the beat, with early on its left and late on its right. */}
            <span className={s.legend} aria-hidden>
              <span>early</span>
              <i className={s.line} />
              <span>late</span>
            </span>
          </div>
          <div className={s.foot}>
            <p className={s.hint}>
              {res ? (
                res.meanErr === null ? (
                  "Tap in the silence, on every beat."
                ) : (
                  <>
                    <b>{Math.round(res.meanAbs!)} ms off</b> on average. {Math.abs(res.meanErr) < 8 ? "Centred on the beat." : `You lean ${Math.round(Math.abs(res.meanErr))} ms ${res.meanErr < 0 ? "early" : "late"}.`}
                  </>
                )
              ) : (
                <>
                  Eight beats in silence. <span className={k.keys}>Space works too.</span>
                </>
              )}
            </p>
            {phase === "result" && (
              <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
                {index + 1 < ROUNDS ? "Next tempo" : "See results"} →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const toneOf = (b: { err: number | null; points: number }) => (b.err === null ? "miss" : b.points >= 90 ? "good" : b.points >= 50 ? "ok" : "off");
