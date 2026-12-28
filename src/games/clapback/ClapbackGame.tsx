"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { click, freqOf, tone, unlockAudio } from "@/games/kit/audio";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import { Glyph } from "@/games/kit/sound-kit";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps } from "@/platform/types";
import { Crowd } from "./Crowd";
import { COUNT_IN, createPatterns, ROUNDS, scoreTake, stepMs, type Take } from "./logic";
import { fx } from "@/platform/fx";
import { sfx } from "@/platform/sfx";
import s from "./Clapback.module.css";

type Phase = "ready" | "listen" | "count" | "tap" | "result";

export function ClapbackGame({ seed, onFinish }: GameViewProps) {
  const patterns = useMemo(() => createPatterns(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [results, setResults] = useState<Take[]>([]);
  const [lit, setLit] = useState<number | null>(null);
  const [beat, setBeat] = useState<number | null>(null);
  /** The count-in is over and the rhythm itself is playing. */
  const [rolling, setRolling] = useState(false);
  const [taps, setTaps] = useState<number[]>([]);
  /** Goes up on every clap, theirs and yours, so the light starts over each time. */
  const [clap, setClap] = useState(0);
  const timers = useRef<number[]>([]);
  const tapsRef = useRef<number[]>([]);
  const expected = useRef<number[]>([]);
  const tapStart = useRef(0);
  const gameStart = useRef(0);
  const resultsRef = useRef<Take[]>([]);
  const finished = useRef(false);
  const p = patterns[index]!;
  const step = stepMs(p);
  const beatMs = step * p.sub;

  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clear, []);
  const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, Math.max(0, ms - performance.now())));

  const run = useCallback(async () => {
    if (phase !== "ready") return;
    if (!gameStart.current) gameStart.current = performance.now();
    const c = await unlockAudio();
    const lead = 450;
    // Map the audio clock to performance.now(), including output delay, so times are when you hear them.
    const offset = c ? performance.now() - c.currentTime * 1000 + (c.outputLatency || c.baseLatency || 0) * 1000 : 0;
    const t0 = performance.now() + lead;
    const toAudio = (ms: number) => (c ? (ms - offset) / 1000 : 0);
    const sound = (ms: number, kind: "count" | "accent" | "clap") => {
      if (!c) return;
      if (kind === "clap") tone(freqOf(19), { at: toAudio(ms), dur: 0.09, type: "square", gain: 0.2 });
      else click({ at: toAudio(ms), accent: kind === "accent" });
    };
    // Listen: count-in, then the pattern.
    setPhase("listen");
    for (let k = 0; k < COUNT_IN; k++) {
      const ms = t0 + k * beatMs;
      sound(ms, k === 0 ? "accent" : "count");
      at(ms, () => setBeat(k));
    }
    const patStart = t0 + COUNT_IN * beatMs;
    at(patStart - 30, () => setBeat(null));
    at(patStart, () => setRolling(true));
    for (const h of p.hits) {
      const ms = patStart + h * step;
      sound(ms, "clap");
      at(ms, () => {
        setLit(h);
        setClap((n) => n + 1);
        fx("hit");
      });
      at(ms + Math.min(160, step * 0.8), () => setLit((x) => (x === h ? null : x)));
    }
    at(patStart + p.steps * step, () => setRolling(false));
    // Your turn: another count-in, then tap.
    const twoStart = patStart + p.steps * step + beatMs;
    for (let k = 0; k < COUNT_IN; k++) {
      const ms = twoStart + k * beatMs;
      sound(ms, k === 0 ? "accent" : "count");
      at(ms, () => {
        setPhase("count");
        setBeat(k);
      });
    }
    const tapAt = twoStart + COUNT_IN * beatMs;
    tapStart.current = tapAt;
    expected.current = p.hits.map((h) => tapAt + h * step);
    tapsRef.current = [];
    setTaps([]);
    at(tapAt - beatMs / 2, () => {
      setPhase("tap");
      setBeat(null);
    });
    at(tapAt + p.steps * step + step, () => {
      const r = scoreTake(expected.current, tapsRef.current, step);
      resultsRef.current = [...resultsRef.current, r];
      setResults(resultsRef.current);
      setPhase("result");
      if (r.quality >= 0.7) sfx.correct(Math.round((r.quality - 0.7) * 16));
      else if (r.quality > 0.3) sfx.near();
      else sfx.wrong();
    });
  }, [phase, p, step, beatMs]);

  const tap = useCallback(
    (time: number) => {
      if (phase === "ready") return void run();
      if (phase !== "tap" && phase !== "count") return;
      setClap((r) => r + 1);
      if (phase === "tap") {
        fx("hit");
        tapsRef.current = [...tapsRef.current, time];
        setTaps(tapsRef.current);
        tone(freqOf(19), { dur: 0.06, type: "square", gain: 0.12 });
      }
    },
    [phase, run],
  );

  const next = useCallback(() => {
    clear();
    if (index + 1 < ROUNDS) {
      setIndex(index + 1);
      setPhase("ready");
      setLit(null);
      setTaps([]);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === " ") {
        e.preventDefault();
        tap(e.timeStamp || performance.now());
      }
      if (e.key === "Enter" && phase === "result") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase === "result" ? results[index] : undefined;
  const total = p.steps * step;
  const hitCount = res ? res.claps.filter((c) => c.err !== null).length : 0;
  const allIn = res && hitCount === p.hits.length && !res.extra;
  const verdict = res ? (res.quality >= 0.7 ? "good" : res.quality > 0.3 ? "near" : "bad") : undefined;
  const prompt =
    phase === "ready" ? "Listen first" : phase === "listen" ? "Listen…" : phase === "count" ? "Your turn in…" : phase === "tap" ? "Tap it back!" : res ? (
      <PointsLine points={res.points} parts={[`${hitCount} of ${p.hits.length} claps${res.extra ? ` · ${res.extra} extra` : ""}`]} multiplier={1} silent missText="No claps in time" />
    ) : (
      ""
    );
  /** Where a moment stands on the strip, in %: the middle of its step. */
  const place = (ms: number) => ((ms + step / 2) / total) * 100;
  // The light runs over the strip while the rhythm plays, and again while you tap, exactly under the steps.
  const sweep = phase === "listen" && rolling ? { from: 0, ms: total } : phase === "tap" ? { from: -beatMs / 2, ms: beatMs / 2 + total + step } : null;

  return (
    <div className={s.game} data-nofx>
      <GameHud round={index + 1} rounds={ROUNDS} label="Rhythm" prompt={prompt} score={sumPoints(results)} />

      <div className={s.play}>
        <div className={`${k.stage} ${s.board}`}>
          <Crowd clap={clap} verdict={verdict} />
          <div className={s.hold}>
            <div className={s.socket}>
              <span className={s.rings} aria-hidden>
                <i />
                <i />
                <i />
                <i />
              </span>
              <button
                type="button"
                className={s.pad}
                data-phase={phase}
                data-tone={phase === "count" ? "near" : verdict}
                data-down={lit !== null || undefined}
                data-testid="clapback-pad"
                onPointerDown={(e) => {
                  e.preventDefault();
                  tap(e.timeStamp || performance.now());
                }}
              >
                <span className={s.face} aria-hidden />
                {clap > 0 && (
                  <span key={clap} className={s.flash} aria-hidden>
                    <i />
                    <i />
                  </span>
                )}
                {beat !== null ? (
                  <b key={`${phase}${beat}`} className={`${s.beat} num`}>
                    {beat + 1}
                  </b>
                ) : (
                  <span className={s.padText}>
                    {phase === "ready" && <Glyph name="note" size={56} />}
                    {phase === "ready" ? (index === 0 ? "Tap to listen" : "Tap for the next rhythm") : phase === "listen" ? "Listen" : phase === "count" ? "Get ready" : phase === "tap" ? "Tap" : allIn ? "All of them!" : "Done"}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className={s.strip} style={{ gridTemplateColumns: `repeat(${p.steps}, minmax(0, 1fr))` }} data-phase={phase} data-testid="clapback-grid" data-hits={p.hits.join(",")} data-step={step.toFixed(1)} data-sub={p.sub}>
          {Array.from({ length: p.steps }, (_, i) => {
            const h = p.hits.indexOf(i);
            const c = res && h >= 0 ? res.claps[h] : undefined;
            return (
              <span
                key={i}
                className={s.cell}
                data-beat={i % p.sub === 0 || undefined}
                data-hit={(phase === "listen" || phase === "result") && h >= 0 ? "" : undefined}
                data-lit={lit === i || undefined}
                data-tone={c ? (c.points >= 70 ? "good" : c.points > 0 ? "near" : "bad") : undefined}
              />
            );
          })}
          {sweep && (
            <span className={s.run} aria-hidden>
              <span className={s.head} style={{ "--from": `${place(sweep.from)}%`, "--to": `${place(sweep.from + sweep.ms)}%`, animationDuration: `${sweep.ms}ms` } as CSSProperties} />
            </span>
          )}
          {(phase === "tap" || phase === "result") &&
            taps.map((t, i) => <span key={i} className={s.tapDot} style={{ left: `${Math.max(1, Math.min(99, place(t - tapStart.current)))}%` }} />)}
        </div>

        <div className={`${k.foot} ${s.foot}`}>
          {phase === "result" && (
            <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
              {index + 1 < ROUNDS ? "Next rhythm" : "See results"} →
            </button>
          )}
          <p className={k.hint}>
            {res ? (
              res.extra ? "White dots are your taps. Extra taps cost 30 each." : "Keys are the rhythm, white dots are your taps."
            ) : (
              <>
                {p.bpm} bpm · {p.sub === 2 ? "eighth notes" : "sixteenth notes"}
                <span className={k.keys}> · Space works too</span>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
