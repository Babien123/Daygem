"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { audioClock, bass, chime, drum, freqOf, pad, pluck, unlockAudio } from "@/games/kit/audio";
import { GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { bell, hz, keys } from "@/games/kit/sound-voices";
import type { GameViewProps } from "@/platform/types";
import { LAYER_COLOR, LAYER_NAME, LayerIcon } from "@/games/kit/sound-icons";
import { type Answer, createRounds, type DropRound, DROP_BARS, FULL_BARS, type Layer, LIVES, listenMs, ROUNDS, scoreAnswer, STEPS, stepMs } from "./logic";
import s from "./Dropout.module.css";

type Phase = "ready" | "full" | "drop" | "answer" | "result";
const LEAD_MS = 350;

/** Schedule one layer's hits for `bars` bars starting at performance time `zero`. */
function playLayer(r: DropRound, l: Layer, zero: number, fromBar: number, bars: number, toAudio: (ms: number) => number) {
  const st = stepMs(r.bpm);
  for (let b = fromBar; b < fromBar + bars; b++) {
    for (const h of r.hits[l]) {
      const at = toAudio(zero + (b * STEPS + h.step) * st);
      const len = (h.len * st) / 1000;
      if (l === "kick") drum("kick", { at, gain: 0.9 });
      else if (l === "snare") drum("snare", { at, gain: 0.75 });
      else if (l === "clap") drum("clap", { at, gain: 0.9 });
      else if (l === "hats") drum("hat", { at, gain: 0.55 });
      else if (l === "bass") bass(freqOf(h.notes[0]!), { at, dur: Math.max(0.18, len * 0.9), gain: 0.3 });
      else if (l === "keys") keys(hz(h.notes), { at, dur: 0.26, gain: 0.1 });
      else if (l === "pad") pad(hz(h.notes), { at, dur: len, gain: 0.07 });
      else if (l === "lead") pluck(freqOf(h.notes[0]!), { at, dur: 0.22, gain: 0.17 });
      else bell(freqOf(h.notes[0]!), { at, dur: 1, gain: 0.14 });
    }
  }
}

export function DropoutGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed, difficulty), [seed, difficulty]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [step, setStep] = useState(-1);
  const [heard, setHeard] = useState(false);
  const [solo, setSolo] = useState(-1);
  const [results, setResults] = useState<Answer[]>([]);
  const [picked, setPicked] = useState<Layer | null>(null);
  const resultsRef = useRef<Answer[]>([]);
  const phaseRef = useRef<Phase>("ready");
  phaseRef.current = phase;
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const raf = useRef(0);
  const timers = useRef<number[]>([]);
  const r = rounds[index]!;
  const lives = LIVES - results.filter((a) => !a.right).length;

  const stopAll = () => {
    cancelAnimationFrame(raf.current);
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => stopAll, []);
  const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms));

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ perfect: all.every((a) => a.right), score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [onFinish]);

  const listen = useCallback(async (round: DropRound) => {
    stopAll();
    const c = await unlockAudio();
    if (!gameStart.current) gameStart.current = performance.now();
    const { toAudio } = audioClock(c);
    const zero = performance.now() + LEAD_MS;
    for (const l of round.layers) {
      playLayer(round, l, zero, 0, FULL_BARS, toAudio);
      if (l !== round.missing) playLayer(round, l, zero, FULL_BARS, DROP_BARS, toAudio);
    }
    // The gap where the drop starts gets a soft rim tick, so the ear knows to switch on.
    drum("rim", { at: toAudio(zero + FULL_BARS * STEPS * stepMs(round.bpm) - stepMs(round.bpm)), gain: 0.5 });
    setPhase("full");
    phaseRef.current = "full";
    const st = stepMs(round.bpm);
    const total = listenMs(round.bpm);
    let last = -2;
    const frame = () => {
      const t = Math.max(0, performance.now() - zero);
      if (performance.now() < zero) {
        raf.current = requestAnimationFrame(frame);
        return;
      }
      if (t >= total) {
        setStep(-1);
        setHeard(true);
        if (phaseRef.current === "full" || phaseRef.current === "drop") {
          if (!askedAt.current) askedAt.current = performance.now();
          setPhase("answer");
        }
        return;
      }
      const k = Math.floor(t / st);
      if (k !== last) {
        last = k;
        setStep(k);
        const want: Phase = k < FULL_BARS * STEPS ? "full" : "drop";
        if (phaseRef.current !== want && phaseRef.current !== "result") setPhase(want);
      }
      raf.current = requestAnimationFrame(frame);
    };
    raf.current = requestAnimationFrame(frame);
  }, []);

  const answer = (l: Layer) => {
    if (phase === "result" || phase === "ready" || !(heard || phase === "answer")) return;
    stopAll();
    const right = l === r.missing;
    const a = scoreAnswer(right, performance.now() - askedAt.current, streakOf(resultsRef.current, (x) => x.right), r.layers.length);
    resultsRef.current = [...resultsRef.current, a];
    setResults(resultsRef.current);
    setPicked(l);
    setPhase("result");
    setStep(-1);
    if (!right) chime(false);
    // Let the missing instrument play alone once, so you hear what vanished.
    void unlockAudio().then((c) => {
      const { toAudio } = audioClock(c);
      const zero = performance.now() + 450;
      playLayer(r, r.missing, zero, 0, 1, toAudio);
      const st = stepMs(r.bpm);
      for (let k = 0; k < STEPS; k++) later(450 + k * st, () => setSolo(k));
      later(450 + STEPS * st, () => setSolo(-1));
    });
    const out = resultsRef.current.filter((x) => !x.right).length >= LIVES || index + 1 >= ROUNDS;
    later(right ? 2600 : 3200, () => {
      if (out) return finish();
      setIndex(index + 1);
      setPicked(null);
      setHeard(false);
      setSolo(-1);
      askedAt.current = 0;
      void listen(rounds[index + 1]!);
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (phase === "ready" && (e.key === " " || e.key === "Enter")) {
        e.preventDefault();
        return void listen(r);
      }
      const n = Number(e.key);
      if (n >= 1 && n <= r.layers.length) answer(r.layers[n - 1]!);
      if (e.key.toLowerCase() === "r" && heard && phase === "answer") void listen(r);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase === "result" ? results[index] : undefined;
  const bar = step < 0 ? -1 : Math.floor(step / STEPS);
  const inStep = step < 0 ? -1 : step % STEPS;
  const canAnswer = phase === "answer" || (heard && (phase === "full" || phase === "drop"));
  const prompt = res ? (
    <PointsLine points={res.points} parts={[`${100 + Math.max(0, r.layers.length - 3) * 15} right`, `${res.speed} speed`]} multiplier={res.mult} silent={!res.right} missText={`It was the ${LAYER_NAME[r.missing].toLowerCase()}`} />
  ) : phase === "ready" ? (
    "Sound on"
  ) : phase === "full" ? (
    "Learn the groove"
  ) : phase === "drop" ? (
    "Something's missing…"
  ) : (
    "Which one went quiet?"
  );

  return (
    <div className={s.game} data-nofx data-testid="dropout">
      <GameHud round={index + 1} rounds={ROUNDS} label="Groove" prompt={prompt} score={sumPoints(results)} timer={null} />
      <div className={s.bar}>
        <span className={s.lives} role="img" aria-label={`${lives} lives`}>
          {Array.from({ length: LIVES }, (_, i) => (
            <span key={i} data-lost={i >= lives || undefined} />
          ))}
        </span>
        <span className={s.level}>{r.layers.length} instruments</span>
      </div>

      <div className={s.stage} data-testid="dropout-stage" data-phase={phase} data-answer={r.missing} data-result={res ? (res.right ? "right" : "wrong") : undefined}>
        <div className={s.timeline} aria-hidden>
          {Array.from({ length: FULL_BARS + DROP_BARS }, (_, b) => {
            const drop = b >= FULL_BARS;
            const fill = step < 0 ? (heard ? 1 : 0) : bar > b ? 1 : bar === b ? (inStep + 1) / STEPS : 0;
            return (
              <span key={b} className={s.seg} data-drop={drop || undefined} data-now={bar === b || undefined}>
                <span className={s.segFill} style={{ transform: `scaleX(${fill})` }} />
                <span className={s.segLbl}>{drop ? "one gone" : "all in"}</span>
              </span>
            );
          })}
        </div>

        <div className={s.grid} data-n={r.layers.length}>
          {r.layers.map((l, i) => {
            const color = LAYER_COLOR[l];
            // While the full groove plays, every card shows and lights its own hits. During the drop they all go dark.
            const showPattern = phase === "full" || (res && l === r.missing);
            const at = phase === "full" ? inStep : res && l === r.missing ? solo : -1;
            const hitNow = at >= 0 && r.hits[l].some((h) => at >= h.step && at < h.step + Math.max(1, Math.min(h.len, 2)));
            const state = res ? (l === r.missing ? "answer" : l === picked ? "picked" : "dim") : undefined;
            return (
              <button
                key={l}
                type="button"
                className={s.card}
                style={{ ["--c" as string]: color }}
                data-testid={`dropout-layer-${l}`}
                data-state={state}
                data-hit={hitNow || undefined}
                data-dark={phase === "drop" || undefined}
                disabled={!canAnswer}
                onClick={() => answer(l)}
              >
                {state === "answer" && res?.right && <Spark tone="good" sparks={12} spread={70} />}
                <span className={s.icon}>
                  <LayerIcon layer={l} color={color} />
                </span>
                <span className={s.name}>
                  {LAYER_NAME[l]}
                  <span className={s.keycap} aria-hidden>
                    {i + 1}
                  </span>
                </span>
                <span className={s.dots} aria-hidden>
                  {Array.from({ length: STEPS }, (_, k) => {
                    const on = r.hits[l].some((h) => h.step === k);
                    return <span key={k} data-on={(showPattern && on) || undefined} data-now={(showPattern && on && k === at) || undefined} />;
                  })}
                </span>
                {state === "answer" && <span className={s.tag}>{res?.right ? "Gone" : "This one"}</span>}
              </button>
            );
          })}
        </div>

        {phase === "ready" && (
          <button type="button" className={s.start} onClick={() => void listen(r)}>
            <span className={s.speaker} aria-hidden>
              ♪
            </span>
            Tap to start the groove
            <small>Two bars with everything, then two with one instrument gone</small>
          </button>
        )}
      </div>

      <div className={s.foot}>
        <button type="button" className={s.replay} onClick={() => void listen(r)} disabled={phase !== "answer"} data-testid="dropout-replay">
          ↺ Hear it again
        </button>
        <span className={s.hint}>{phase === "drop" ? "Which part can't you hear any more?" : heard ? "Tap the instrument that went quiet" : "Watch each card light up as it plays"}</span>
      </div>
    </div>
  );
}
