"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { audioClock, drum, unlockAudio } from "@/games/kit/audio";
import { GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { Bars, sound, SoundStart } from "@/games/kit/sound-kit";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps } from "@/platform/types";
import { type Answer, changeAtMs, createRounds, DRUMS, giveUpMs, judgeTap, LIVES, type OddRound, ROUNDS, STEPS, stepMs } from "./logic";
import { Beats, DRUM_COLOR, Label, stepAngle, Tonearm, Vinyl } from "./Record";
import { Deck } from "./Deck";
import s from "./OddBeat.module.css";

type Phase = "ready" | "loop" | "result";
const LEVELS = ["Hits come and go", "Kicks on the move", "Sixteenth nudges", "Quick and busy"];
const DRUM_NAME = { kick: "Kick", snare: "Snare", hat: "Hat" };
const LEAD_MS = 300;

export function OddBeatGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [results, setResults] = useState<Answer[]>([]);
  const [barNo, setBarNo] = useState(0);
  const [tapKey, setTapKey] = useState(0);
  const resultsRef = useRef<Answer[]>([]);
  const zero = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const sched = useRef(0);
  const raf = useRef(0);
  const timers = useRef<number[]>([]);
  const disc = useRef<HTMLDivElement>(null);
  const angle = useRef(0);
  const phaseRef = useRef<Phase>("ready");
  phaseRef.current = phase;
  const r = rounds[index]!;
  const lives = LIVES - results.filter((a) => a.outcome !== "caught").length;

  const stop = () => {
    window.clearInterval(sched.current);
    cancelAnimationFrame(raf.current);
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => stop, []);
  const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms));

  /** Turns the record so that far, at once or gliding there in `ms`. */
  const turn = (deg: number, ms = 0) => {
    angle.current = deg;
    if (!disc.current) return;
    disc.current.style.transition = ms ? `transform ${ms}ms cubic-bezier(0.5, 0, 0.2, 1)` : "none";
    disc.current.style.transform = `rotate(${deg}deg)`;
  };

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [onFinish]);

  const settle = useCallback(
    (round: OddRound, i: number, tapMs: number | null) => {
      if (phaseRef.current !== "loop") return;
      stop();
      phaseRef.current = "result";
      const a = judgeTap(round, tapMs, streakOf(resultsRef.current, (x) => x.outcome === "caught"));
      resultsRef.current = [...resultsRef.current, a];
      setResults(resultsRef.current);
      setPhase("result");
      if (a.outcome === "caught") {
        // Turn the odd beat in under the needle, the short way round.
        const at = round.mutation.to ?? round.mutation.from ?? 0;
        const now = angle.current;
        turn(now + ((((stepAngle(at) - now) % 360) + 540) % 360) - 180, 700);
      } else {
        // Play the changed bar once more, so you hear what you were listening for, and see it pass.
        turn(Math.ceil(angle.current / 360) * 360, 420);
        void unlockAudio().then((c) => {
          const clock = audioClock(c);
          const t0 = performance.now() + 500;
          const st = stepMs(round.bpm);
          for (const d of DRUMS) for (const step of round.after[d]) drum(d, { at: clock.toAudio(t0 + step * st), gain: d === "hat" ? 0.5 : 0.9 });
          const spin = () => {
            const part = (performance.now() - t0) / (st * STEPS);
            if (phaseRef.current !== "result" || part >= 1) return;
            if (part > 0) turn(part * 360);
            raf.current = requestAnimationFrame(spin);
          };
          raf.current = requestAnimationFrame(spin);
        });
      }
      const out = resultsRef.current.filter((x) => x.outcome !== "caught").length >= LIVES || i + 1 >= ROUNDS;
      later(a.outcome === "caught" ? 1800 : 2600, () => {
        if (out) return finish();
        setIndex(i + 1);
        void begin(rounds[i + 1]!, i + 1);
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [finish, rounds],
  );

  const begin = useCallback(
    async (round: OddRound, i: number) => {
      const c = await unlockAudio();
      if (!gameStart.current) gameStart.current = performance.now();
      const clock = audioClock(c);
      const st = stepMs(round.bpm);
      const barMs = st * STEPS;
      zero.current = performance.now() + LEAD_MS;
      setBarNo(0);
      setPhase("loop");
      phaseRef.current = "loop";
      let step = 0;
      const tick = () => {
        const until = performance.now() - zero.current + 300;
        while (step * st < until) {
          const bar = Math.floor(step / STEPS);
          const at = step % STEPS;
          const p = bar >= round.changeBar ? round.after : round.before;
          for (const d of DRUMS) if (p[d].includes(at)) drum(d, { at: clock.toAudio(zero.current + step * st), gain: d === "hat" ? 0.5 : 0.9 });
          step++;
        }
      };
      tick();
      sched.current = window.setInterval(tick, 40);
      let lastBar = -1;
      const frame = () => {
        const now = Math.max(0, performance.now() - zero.current);
        turn((now / barMs) * 360);
        const b = Math.floor(now / barMs);
        if (b !== lastBar) setBarNo((lastBar = b));
        if (now >= giveUpMs(round)) return settle(round, i, null);
        raf.current = requestAnimationFrame(frame);
      };
      raf.current = requestAnimationFrame(frame);
    },
    [settle],
  );

  const tap = (at: number) => {
    if (phase === "ready") return void begin(r, index);
    if (phase !== "loop") return;
    setTapKey((n) => n + 1);
    settle(r, index, at - zero.current);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        tap(e.timeStamp || performance.now());
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase === "result" ? results[index] : undefined;
  const caught = res?.outcome === "caught";
  const m = r.mutation;

  return (
    <div className={s.game} data-nofx>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Loop"
        prompt={
          res ? (
            caught ? (
              <PointsLine points={res.points} parts={["100 caught", `${res.speed} speed`]} multiplier={res.mult} />
            ) : (
              <PointsLine points={0} parts={[]} multiplier={1} missText={res.outcome === "early" ? "Too early, nothing had changed" : "Missed it"} />
            )
          ) : phase === "ready" ? (
            "Sound on"
          ) : (
            "Tap when it changes"
          )
        }
        score={sumPoints(results)}
        lives={{ left: lives, total: LIVES }}
      />

      <div className={k.duo}>
        <div
          className={`${k.stage} ${sound.frame} ${s.board}`}
          data-tone={res ? (caught ? "good" : "bad") : undefined}
          data-testid="oddbeat-stage"
          data-phase={phase}
          data-zero={phase === "loop" ? zero.current.toFixed(2) : undefined}
          data-change={changeAtMs(r).toFixed(1)}
          data-result={res?.outcome}
        >
          <Deck />
          <div className={`${s.hold} ${sound.wake}`} data-asleep={phase === "ready" || undefined}>
            <div className={s.player} aria-hidden>
              <Vinyl />
              <div ref={disc} className={s.disc}>
                <Beats before={r.before} after={r.after} mutation={m} shown={!!res} />
              </div>
              <Label>
                {res ? (
                  <b className={s.verdict}>{caught ? `${Math.round(res.reaction!)}` : res.outcome === "early" ? "Early" : "Missed"}</b>
                ) : (
                  <b className={s.bar} key={barNo}>
                    {barNo + 1}
                  </b>
                )}
                {(!res || caught) && <small>{res ? "ms" : "bar"}</small>}
              </Label>
              <Tonearm playing={phase !== "ready"} />
            </div>
          </div>
          {caught && <Spark tone="great" sparks={18} spread={170} />}
          {res && (
            <span className={`${k.chip} ${s.what}`}>
              {DRUM_NAME[m.drum]} {m.kind === "add" ? "added" : m.kind === "remove" ? "dropped" : "moved"}
            </span>
          )}
          {phase === "ready" && <SoundStart title="Tap to start the loop" note="Learn it, then catch the one hit that changes" onClick={() => tap(performance.now())} />}
        </div>

        <div>
          <button
            type="button"
            className={`${k.tile} ${s.pad}`}
            data-tone={caught ? "good" : phase === "loop" ? "hero" : undefined}
            data-phase={phase}
            data-testid="oddbeat-pad"
            disabled={phase === "result"}
            onPointerDown={(e) => {
              e.preventDefault();
              tap(e.timeStamp || performance.now());
            }}
          >
            {tapKey > 0 && <span key={tapKey} className={s.ripple} />}
            <span className={s.padText}>{!res ? "It changed!" : caught ? "Caught it" : "Listen…"}</span>
            {res && !caught ? (
              <Bars on count={9} />
            ) : (
              <span className={s.padSub}>
                {phase === "loop" ? (
                  <>
                    Tap the moment one hit is different<span className={k.keys}> · Space</span>
                  </>
                ) : caught ? (
                  "Next loop coming up"
                ) : (
                  "This is your button"
                )}
              </span>
            )}
          </button>
          <div className={sound.row}>
            <span className={k.chip}>{LEVELS[r.level]}</span>
            <span className={s.legend}>
              {DRUMS.map((d) => (
                <span key={d}>
                  <i style={{ background: DRUM_COLOR[d] }} />
                  {d}
                </span>
              ))}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
