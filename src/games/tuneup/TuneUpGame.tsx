"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { chime, type Drone, drone, freqOf, unlockAudio } from "@/games/kit/audio";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { sound, SoundStart } from "@/games/kit/sound-kit";
import k from "@/games/kit/Stage.module.css";
import { fx } from "@/platform/fx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { Knob, turnOf } from "./Knob";
import { type Answer, centsAt, createRounds, DIAL, ROUND_MS, ROUNDS, scoreAnswer, verdict } from "./logic";
import { Panel } from "./Panel";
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
    async (at: number) => {
      const round = rounds[at]!;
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
    if (a.points > 0) fx("good", a.quality);
    else fx("bad");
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
      // Said here as well, so the new round is never painted as if it had an answer already.
      setPhase("ref");
      setDial(0);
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
  const off = a ? Math.abs(Math.round(a.cents)) : 0;

  return (
    <div className={s.game} data-nofx>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "ready" ? (
            "Sound on"
          ) : phase === "ref" ? (
            "Listen to the reference"
          ) : phase === "tune" ? (
            "Turn until the wobble stops"
          ) : a && a.points > 0 ? (
            <PointsLine points={a.points} parts={[`${a.accuracy} accuracy`, `${a.speed} speed`]} multiplier={a.multiplier} silent />
          ) : (
            <Miss silent>Too far off</Miss>
          )
        }
        score={sumPoints(answers)}
        timer={live ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <div className={k.duo}>
        <div className={`${k.stage} ${sound.frame} ${s.board}`} data-tone={a ? (off <= 15 ? "good" : a.points > 0 ? "near" : "bad") : undefined} data-testid="tuneup-stage" data-phase={phase} data-answer={-r.start} data-wave={r.wave}>
          <Panel />
          <div className={`${s.hold} ${sound.wake}`} data-asleep={phase === "ready" || undefined}>
            <div
              className={s.grip}
              data-live={live || undefined}
              onPointerDown={(e) => {
                if (!live) return;
                e.currentTarget.setPointerCapture?.(e.pointerId);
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
              <Knob dial={dial} answer={a ? -r.start : undefined} ref1={phase === "ref" || live || !!a} mine={(live && !solo) || !!a} still={!!a && off <= 2} />
            </div>
            {a && (
              <div className={s.result}>
                <span className={s.verdict}>{verdict(a.cents)}</span>
                <span className={s.cents}>{off === 0 ? "0 cents off" : `${off} cents ${a.cents > 0 ? "sharp" : "flat"}`}</span>
                {off <= 6 && <Spark tone="great" sparks={22} spread={190} />}
              </div>
            )}
          </div>
          {r.wave === "triangle" && phase !== "ready" && <span className={`${k.chip} ${s.fact}`}>Brighter reference: match the pitch</span>}
          {phase === "ready" && (
            <SoundStart
              title="Tap to listen"
              note="Match your note to the reference. Headphones help."
              onClick={() => {
                gameStart.current = performance.now();
                void begin(0);
              }}
            />
          )}
        </div>
        <div className={s.side}>
          {a ? (
            <Meter cents={a.cents} />
          ) : (
            <div className={s.controls}>
              <button type="button" className={k.step} onClick={() => setTo(dial - 2)} disabled={!live} aria-label="Lower a little">
                −
              </button>
              <input
                className={k.range}
                style={{ "--v": (dial + DIAL) / (2 * DIAL) } as CSSProperties}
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
              <button type="button" className={k.step} onClick={() => setTo(dial + 2)} disabled={!live} aria-label="Raise a little">
                +
              </button>
            </div>
          )}
          <div className={s.actions}>
            {phase === "reveal" ? (
              <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
                {index + 1 < ROUNDS ? "Next note" : "See results"}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className={k.quiet}
                  disabled={!live}
                  data-on={solo || undefined}
                  onPointerDown={() => setSolo(true)}
                  onPointerUp={() => setSolo(false)}
                  onPointerLeave={() => setSolo(false)}
                  onKeyDown={(e) => e.key === " " && setSolo(true)}
                  onKeyUp={(e) => e.key === " " && setSolo(false)}
                >
                  {solo ? "Reference only…" : "Hold: reference only"}
                </button>
                <button type="button" className={k.next} onClick={lock} disabled={!live}>
                  Lock in
                </button>
              </>
            )}
          </div>
          <p className={`${k.hint} ${s.hint}`}>
            Drag the knob or the slider. <span className={k.keys}>Arrow keys work too, with Shift for bigger steps. Enter locks in.</span>
          </p>
        </div>
      </div>
    </div>
  );
}

/** How far off, enlarged: the middle is the reference, one step is ten cents. */
function Meter({ cents }: { cents: number }) {
  const x = 50 + Math.max(-60, Math.min(60, cents)) * 0.75;
  return (
    <div className={s.meter}>
      <span className={s.scale}>
        <i className={s.ok} />
        {Array.from({ length: 13 }, (_, i) => (
          <i key={i} className={s.tick} style={{ left: `${50 + (i - 6) * 7.5}%` }} data-mid={i === 6 || undefined} />
        ))}
        <i className={s.you} style={{ left: `${x}%`, "--from": `${(50 - x) * 4}px` } as CSSProperties} />
      </span>
      <span className={s.ends}>
        <span>Flat</span>
        <span>In tune</span>
        <span>Sharp</span>
      </span>
    </div>
  );
}
