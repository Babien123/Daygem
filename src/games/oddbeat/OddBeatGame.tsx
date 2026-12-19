"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { audioClock, drum, unlockAudio } from "@/games/kit/audio";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps } from "@/platform/types";
import { type Answer, changeAtMs, createRounds, type Drum, DRUMS, giveUpMs, judgeTap, LIVES, type OddRound, ROUNDS, STEPS, stepMs } from "./logic";
import s from "./OddBeat.module.css";

type Phase = "ready" | "loop" | "result";
const LEVELS = ["Hits come and go", "Kicks on the move", "Sixteenth nudges", "Quick and busy"];
const RADIUS: Record<Drum, number> = { hat: 92, snare: 72, kick: 52 };
const COLOR: Record<Drum, string> = { kick: "#ec6fd6", snare: "#5fc8f0", hat: "#f4b860" };
const LEAD_MS = 300;

const pos = (step: number, r: number) => {
  const a = (step / STEPS) * Math.PI * 2 - Math.PI / 2;
  return { x: 120 + Math.cos(a) * r, y: 120 + Math.sin(a) * r };
};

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
  const hand = useRef<SVGGElement>(null);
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
      // Play the changed bar once more, so you hear what you were listening for.
      if (a.outcome !== "caught") {
        void unlockAudio().then((c) => {
          const clock = audioClock(c);
          const t0 = performance.now() + 500;
          const st = stepMs(round.bpm);
          for (const d of DRUMS) for (const k of round.after[d]) drum(d, { at: clock.toAudio(t0 + k * st), gain: d === "hat" ? 0.5 : 0.9 });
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
          const k = step % STEPS;
          const p = bar >= round.changeBar ? round.after : round.before;
          for (const d of DRUMS) if (p[d].includes(k)) drum(d, { at: clock.toAudio(zero.current + step * st), gain: d === "hat" ? 0.5 : 0.9 });
          step++;
        }
      };
      tick();
      sched.current = window.setInterval(tick, 40);
      let lastBar = -1;
      const frame = () => {
        const now = Math.max(0, performance.now() - zero.current);
        if (hand.current) hand.current.style.transform = `rotate(${((now % barMs) / barMs) * 360}deg)`;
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
    setTapKey((k) => k + 1);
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
  const m = r.mutation;
  const reveal = !!res;

  return (
    <div className={s.game} data-nofx>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Loop"
        prompt={
          res ? (
            res.outcome === "caught" ? (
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
        timer={null}
      />
      <div className={s.bar}>
        <span className={s.lives} role="img" aria-label={`${lives} lives`}>
          {Array.from({ length: LIVES }, (_, i) => (
            <span key={i} data-lost={i >= lives || undefined} />
          ))}
        </span>
        <span className={s.level}>{LEVELS[r.level]}</span>
      </div>

      <div
        className={s.stage}
        data-testid="oddbeat-stage"
        data-phase={phase}
        data-zero={phase === "loop" ? zero.current.toFixed(2) : undefined}
        data-change={changeAtMs(r).toFixed(1)}
        data-result={res?.outcome}
      >
        <svg viewBox="0 0 240 240" className={s.ring} aria-hidden>
          <circle cx="120" cy="120" r="106" className={s.rim} />
          {Array.from({ length: STEPS }, (_, k) => {
            const a = pos(k, 106);
            return <circle key={`t${k}`} cx={a.x} cy={a.y} r={k % 4 === 0 ? 2.6 : 1.4} className={s.tick} />;
          })}
          {DRUMS.map((d) =>
            Array.from({ length: STEPS }, (_, k) => {
              const p = pos(k, RADIUS[d]);
              const was = r.before[d].includes(k);
              const now = r.after[d].includes(k);
              const changed = reveal && was !== now;
              const on = reveal ? now : false;
              // While looping, the original pattern shows faintly so you can learn it (the change never shows).
              const ghost = !reveal && phase === "loop" && was;
              return (
                <circle
                  key={`${d}${k}`}
                  cx={p.x}
                  cy={p.y}
                  r={on || changed ? 7 : ghost ? 5 : 2.4}
                  className={s.cell}
                  data-on={on || undefined}
                  data-ghost={ghost || undefined}
                  data-gone={changed && !now ? true : undefined}
                  data-new={changed && now ? true : undefined}
                  style={{ ["--c" as string]: COLOR[d], animationDelay: reveal ? `${k * 25}ms` : undefined }}
                />
              );
            }),
          )}
          {reveal && m.from !== null && m.to !== null && (
            <path
              d={(() => {
                const a = pos(m.from, RADIUS[m.drum] + 14);
                const b = pos(m.to, RADIUS[m.drum] + 14);
                return `M${a.x} ${a.y} L${b.x} ${b.y}`;
              })()}
              className={s.arrow}
            />
          )}
          <g ref={hand} className={s.hand} data-on={phase === "loop" || undefined}>
            <line x1="120" y1="120" x2="120" y2="12" />
            <circle cx="120" cy="12" r="5" />
          </g>
          <circle cx="120" cy="120" r="30" className={s.hub} />
        </svg>
        <div className={s.center}>
          {phase === "loop" ? (
            <>
              <span className={s.barNum}>{barNo + 1}</span>
              <span className={s.barLbl}>bar</span>
            </>
          ) : res ? (
            <span className={s.verdict} data-o={res.outcome}>
              {res.outcome === "caught" ? `${Math.round(res.reaction!)} ms` : res.outcome === "early" ? "Early" : "Missed"}
            </span>
          ) : null}
        </div>
        {res && (
          <div className={s.legend}>
            {DRUMS.map((d) => (
              <span key={d} style={{ ["--c" as string]: COLOR[d] }}>
                {d}
              </span>
            ))}
            <span className={s.what}>
              {m.drum === "kick" ? "Kick" : m.drum === "snare" ? "Snare" : "Hat"} {m.kind === "add" ? "added" : m.kind === "remove" ? "dropped" : "moved"}
            </span>
          </div>
        )}
      </div>

      <button
        type="button"
        className={s.pad}
        data-phase={phase}
        data-testid="oddbeat-pad"
        disabled={phase === "result"}
        onPointerDown={(e) => {
          e.preventDefault();
          tap(e.timeStamp || performance.now());
        }}
      >
        <span key={tapKey} className={s.ripple} />
        <span className={s.padText}>{phase === "ready" ? (index === 0 ? "Tap to start the loop" : "Next loop") : phase === "loop" ? "It changed!" : res?.outcome === "caught" ? "Caught it" : "Listen…"}</span>
        <span className={s.padSub}>{phase === "loop" ? "Tap the moment one hit is different · Space" : phase === "ready" ? "Learn the loop, then catch the change" : ""}</span>
      </button>
    </div>
  );
}
