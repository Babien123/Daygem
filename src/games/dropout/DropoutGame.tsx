"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { paint } from "@/components/play/palette";
import { audioClock, bass, chime, drum, freqOf, pad, pluck, unlockAudio } from "@/games/kit/audio";
import { GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { LAYER_HUE, LAYER_NAME, LayerIcon } from "@/games/kit/sound-icons";
import { Glyph, sound, SoundStart } from "@/games/kit/sound-kit";
import { bell, hz, keys } from "@/games/kit/sound-voices";
import k from "@/games/kit/Stage.module.css";
import { fx } from "@/platform/fx";
import type { GameViewProps } from "@/platform/types";
import { type Answer, createRounds, type DropRound, DROP_BARS, FULL_BARS, type Layer, LIVES, listenMs, ROUNDS, scoreAnswer, STEPS, stepMs } from "./logic";
import { Club } from "./Club";
import s from "./Dropout.module.css";

type Phase = "ready" | "full" | "drop" | "answer" | "result";
const LEAD_MS = 350;
/** Columns and rows of loudspeakers, by how many there are: on a tall board, a squarer one and a wide one. */
const SHAPE: Record<number, [[number, number], [number, number], [number, number]]> = {
  3: [[2, 2], [3, 1], [3, 1]],
  4: [[2, 2], [2, 2], [4, 1]],
  5: [[2, 3], [3, 2], [5, 1]],
  6: [[2, 3], [3, 2], [6, 1]],
  7: [[3, 3], [4, 2], [4, 2]],
};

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
      const now = Math.floor(t / st);
      if (now !== last) {
        last = now;
        setStep(now);
        const want: Phase = now < FULL_BARS * STEPS ? "full" : "drop";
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
    if (!right) {
      chime(false);
      fx("bad");
    }
    // Let the missing instrument play alone once, so you hear what vanished.
    void unlockAudio().then((c) => {
      const { toAudio } = audioClock(c);
      const zero = performance.now() + 450;
      playLayer(r, r.missing, zero, 0, 1, toAudio);
      const st = stepMs(r.bpm);
      for (let i = 0; i < STEPS; i++) later(450 + i * st, () => setSolo(i));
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

  const shape = SHAPE[r.layers.length]!;

  return (
    <div className={s.game} data-nofx data-testid="dropout">
      <GameHud round={index + 1} rounds={ROUNDS} label="Groove" prompt={prompt} score={sumPoints(results)} lives={{ left: lives, total: LIVES }} />

      <div
        className={`${k.stage} ${sound.frame} ${s.board}`}
        data-tone={res ? (res.right ? "good" : "bad") : undefined}
        data-testid="dropout-stage"
        data-phase={phase}
        data-answer={r.missing}
        data-result={res ? (res.right ? "right" : "wrong") : undefined}
      >
        <Club />
        <div className={s.timeline} aria-hidden>
          {Array.from({ length: FULL_BARS + DROP_BARS }, (_, b) => {
            const drop = b >= FULL_BARS;
            const fill = step < 0 ? (heard ? 1 : 0) : bar > b ? 1 : bar === b ? (inStep + 1) / STEPS : 0;
            return (
              <span key={b} className={s.bar} data-drop={drop || undefined} data-now={bar === b || undefined}>
                <i style={{ transform: `scaleX(${fill})` }} />
                <b>{drop ? "One gone" : "All in"}</b>
              </span>
            );
          })}
        </div>

        <div className={`${s.wall} ${sound.wake}`} data-asleep={phase === "ready" || undefined}>
          <div className={s.stack} style={{ "--tc": shape[0][0], "--tr": shape[0][1], "--sc": shape[1][0], "--sr": shape[1][1], "--wc": shape[2][0], "--wr": shape[2][1] } as CSSProperties}>
            {r.layers.map((l, i) => {
              // While the full groove plays, every speaker shows and lights its own hits. During the drop they all look the same.
              const solos = !!res && l === r.missing;
              const showPattern = phase === "full" || solos;
              const at = phase === "full" ? inStep : solos ? solo : -1;
              const hit = at < 0 ? undefined : r.hits[l].findLast((h) => at >= h.step && at < h.step + Math.max(1, Math.min(h.len, 2)));
              const state = res ? (l === r.missing ? "answer" : l === picked ? "picked" : "dim") : undefined;
              return (
                <button
                  key={l}
                  type="button"
                  className={s.speaker}
                  style={paint(state === "picked" ? "ruby" : state === "dim" ? "orchid" : LAYER_HUE[l])}
                  data-testid={`dropout-layer-${l}`}
                  data-state={state}
                  data-ask={canAnswer || undefined}
                  disabled={!canAnswer}
                  onClick={() => answer(l)}
                >
                  <Cone on={showPattern ? r.hits[l].map((h) => h.step) : []} now={at} beat={hit ? `${bar}-${hit.step}` : null} />
                  <span className={s.icon}>
                    <LayerIcon layer={l} size="100%" />
                  </span>
                  <span className={s.name}>
                    {LAYER_NAME[l]}
                    <span className={k.keycap} style={{ background: "var(--c-b)" }} aria-hidden>
                      {i + 1}
                    </span>
                  </span>
                  {state === "answer" && res?.right && <Spark tone="great" sparks={16} spread={120} />}
                  {state === "answer" && <span className={`${k.chip} ${s.tag}`}>{res?.right ? "Gone" : "This one"}</span>}
                </button>
              );
            })}
          </div>
        </div>
        {phase === "ready" && <SoundStart title="Tap to start the groove" note="Two bars with everything, then two with one instrument gone" onClick={() => void listen(r)} />}
      </div>

      <div className={sound.row}>
        <button type="button" className={k.quiet} onClick={() => void listen(r)} disabled={phase !== "answer"} data-testid="dropout-replay">
          <Glyph name="again" size={20} /> Hear it again
        </button>
        <span className={k.chip}>{r.layers.length} instruments</span>
        <p className={`${k.hint} ${s.hint}`}>{phase === "drop" ? "Which part can't you hear any more?" : heard ? "Tap the instrument that went quiet" : "Watch each speaker light up as it plays"}</p>
      </div>
    </div>
  );
}

/** A loudspeaker. The lamps round its rim are the steps of the bar: `on` are the ones this instrument plays, and `beat` changes for every hit. */
function Cone({ on, now, beat }: { on: number[]; now: number; beat: string | null }) {
  return (
    <svg viewBox="-60 -60 120 120" className={s.cone} aria-hidden>
      <circle cy={4} r={57} fill="var(--c-lo)" />
      <circle r={57} fill="var(--c-b)" stroke="rgb(var(--c-t))" strokeWidth={2} />
      <circle r={47} fill="var(--c-lo)" />
      {Array.from({ length: STEPS }, (_, i) => {
        const a = (i / STEPS) * Math.PI * 2 - Math.PI / 2;
        const lit = on.includes(i);
        return <circle key={i} cx={(Math.cos(a) * 52).toFixed(2)} cy={(Math.sin(a) * 52).toFixed(2)} r={lit ? (now === i ? 4.6 : 3.1) : 1.5} fill={lit ? "#fff" : "var(--c-lo)"} />;
      })}
      {beat && <circle key={`r${beat}`} r={47} className={s.ring} />}
      <g key={beat ?? "rest"} className={s.skin} data-hit={beat ? true : undefined}>
        <circle r={43} fill="var(--c-b)" />
        <circle r={43} className={s.glow} />
        <circle r={33} fill="none" stroke="var(--c-lo)" strokeOpacity={0.35} strokeWidth={2.5} />
        <circle r={25} fill="var(--c-a)" stroke="rgb(var(--c-t))" strokeWidth={1.5} />
        <path d="M-34 -17a38 38 0 0 1 24 -20" fill="none" stroke="#fff" strokeWidth={3.4} strokeLinecap="round" opacity={0.85} />
      </g>
    </svg>
  );
}
