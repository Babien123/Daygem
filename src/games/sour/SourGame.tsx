"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { audioClock, bass, chime, freqOf, pad, tone, unlockAudio } from "@/games/kit/audio";
import { GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { hz } from "@/games/kit/sound-voices";
import type { GameViewProps } from "@/platform/types";
import { type Answer, beatMs, createRounds, LIVES, ROUNDS, scoreAnswer, type SourRound, tuneMs } from "./logic";
import s from "./Sour.module.css";

type Phase = "ready" | "play" | "answer" | "result";
const LEAD_MS = 350;
const LEVELS = ["Long notes", "A few quick ones", "Busy tunes"];
const TOP = 10; // degrees 0..9 drawn, plus headroom

function playTune(r: SourRound, zero: number, toAudio: (ms: number) => number) {
  const b = beatMs(r.bpm);
  for (const c of r.chords) {
    pad(hz(c.semis), { at: toAudio(zero + c.t * b), dur: (c.dur * b) / 1000 + 0.05, gain: 0.05 });
    bass(freqOf(c.semis[0]! - 12), { at: toAudio(zero + c.t * b), dur: ((c.dur * b) / 1000) * 0.9, gain: 0.2 });
  }
  for (const n of r.notes) tone(freqOf(n.semi), { at: toAudio(zero + n.t * b), dur: Math.max(0.25, ((n.dur * b) / 1000) * 0.95), gain: 0.3 });
}

export function SourGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed, difficulty), [seed, difficulty]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [cur, setCur] = useState(-1);
  const [heardUpTo, setHeardUpTo] = useState(-1);
  const [results, setResults] = useState<Answer[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [fix, setFix] = useState<"sour" | "sweet" | null>(null);
  const resultsRef = useRef<Answer[]>([]);
  const phaseRef = useRef<Phase>("ready");
  phaseRef.current = phase;
  const sourAt = useRef(0);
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

  const listen = useCallback(async (round: SourRound, first: boolean) => {
    stopAll();
    const c = await unlockAudio();
    if (!gameStart.current) gameStart.current = performance.now();
    const { toAudio } = audioClock(c);
    const zero = performance.now() + LEAD_MS;
    playTune(round, zero, toAudio);
    if (first) sourAt.current = zero + round.notes[round.wrong]!.t * beatMs(round.bpm);
    setPhase("play");
    phaseRef.current = "play";
    const b = beatMs(round.bpm);
    const total = tuneMs(round);
    let last = -2;
    const frame = () => {
      const now = performance.now();
      if (phaseRef.current === "result") return;
      const t = Math.max(0, now - zero);
      if (now >= zero + total + 150) {
        setCur(-1);
        setHeardUpTo(round.notes.length - 1);
        setPhase("answer");
        return;
      }
      let k = -1;
      if (now >= zero) for (let i = 0; i < round.notes.length; i++) if (round.notes[i]!.t * b <= t) k = i;
      if (k !== last) {
        last = k;
        setCur(k);
        setHeardUpTo((h) => Math.max(h, k));
      }
      raf.current = requestAnimationFrame(frame);
    };
    raf.current = requestAnimationFrame(frame);
  }, []);

  const answer = (i: number) => {
    if ((phase !== "play" && phase !== "answer") || i > heardUpTo) return;
    stopAll();
    const right = i === r.wrong;
    const a = scoreAnswer(right, performance.now() - sourAt.current, streakOf(resultsRef.current, (x) => x.right));
    resultsRef.current = [...resultsRef.current, a];
    setResults(resultsRef.current);
    setPicked(i);
    setPhase("result");
    setCur(-1);
    if (!right) chime(false);
    // Play the sour version, then the sweet one, with the note before it for context.
    void unlockAudio().then((c) => {
      const { toAudio } = audioClock(c);
      const prev = r.notes[r.wrong - 1]!;
      const chord = r.chords.find((ch) => r.notes[r.wrong]!.t >= ch.t && r.notes[r.wrong]!.t < ch.t + ch.dur)!;
      const t0 = performance.now() + 500;
      for (const [k, semi] of [r.notes[r.wrong]!.semi, r.rightSemi].entries()) {
        const at = t0 + k * 1300;
        pad(hz(chord.semis), { at: toAudio(at), dur: 1.1, gain: 0.045 });
        tone(freqOf(prev.semi), { at: toAudio(at), dur: 0.4, gain: 0.26 });
        tone(freqOf(semi), { at: toAudio(at + 420), dur: 0.7, gain: 0.3 });
        later(at - performance.now() + 400, () => setFix(k === 0 ? "sour" : "sweet"));
      }
      later(t0 - performance.now() + 2700, () => setFix(null));
    });
    const out = resultsRef.current.filter((x) => !x.right).length >= LIVES || index + 1 >= ROUNDS;
    later(right ? 3300 : 3800, () => {
      if (out) return finish();
      setIndex(index + 1);
      setPicked(null);
      setHeardUpTo(-1);
      setFix(null);
      void listen(rounds[index + 1]!, true);
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (phase === "ready" && (e.key === " " || e.key === "Enter")) {
        e.preventDefault();
        return void listen(r, true);
      }
      if (e.key.toLowerCase() === "r" && phase === "answer") void listen(r, false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase === "result" ? results[index] : undefined;
  const wrongNote = r.notes[r.wrong]!;
  const prompt = res ? (
    <PointsLine points={res.points} parts={["100 found", `${res.speed} speed`]} multiplier={res.mult} silent={!res.right} missText={`Note ${r.wrong + 1} was the sour one`} />
  ) : phase === "ready" ? (
    "Sound on"
  ) : phase === "play" ? (
    "Tap it when it sounds wrong"
  ) : (
    "Which note was sour?"
  );

  return (
    <div className={s.game} data-nofx data-testid="sour">
      <GameHud round={index + 1} rounds={ROUNDS} label="Tune" prompt={prompt} score={sumPoints(results)} timer={null} />
      <div className={s.bar}>
        <span className={s.lives} role="img" aria-label={`${lives} lives`}>
          {Array.from({ length: LIVES }, (_, i) => (
            <span key={i} data-lost={i >= lives || undefined} />
          ))}
        </span>
        <span className={s.level}>{LEVELS[r.level]}</span>
      </div>

      <div className={s.stage} data-testid="sour-stage" data-phase={phase} data-wrong={r.wrong} data-result={res ? (res.right ? "right" : "wrong") : undefined}>
        <div className={s.roll} style={{ ["--n" as string]: r.notes.length }}>
          {r.notes.map((n, i) => {
            const heard = i <= heardUpTo;
            const state = res ? (i === r.wrong ? "answer" : i === picked ? "picked" : "dim") : undefined;
            const y = (1 - (n.deg + 0.5) / TOP) * 100;
            const w = n.dur >= 1.5 ? 88 : n.dur >= 1 ? 70 : 44;
            const isWrong = res && i === r.wrong;
            return (
              <button
                key={i}
                type="button"
                className={s.col}
                data-testid={`sour-note-${i}`}
                data-heard={heard || undefined}
                data-now={i === cur || undefined}
                data-state={state}
                disabled={!heard || phase === "result" || phase === "ready"}
                aria-label={`Note ${i + 1}`}
                onClick={() => answer(i)}
              >
                {isWrong && (
                  <span className={s.ghost} data-on={fix === "sour" || undefined} style={{ top: `${y + (wrongNote.semi > r.rightSemi ? -4 : 4)}%`, width: `${w}%` }} />
                )}
                <span className={s.pill} data-on={(isWrong && fix === "sweet") || undefined} style={{ top: `${y}%`, width: `${w}%` }} />
                {isWrong && res?.right && <Spark tone="good" sparks={10} spread={50} />}
                <span className={s.num}>{i + 1}</span>
              </button>
            );
          })}
        </div>
        {res && (
          <div className={s.fix} aria-live="polite">
            <span data-on={fix === "sour" || undefined} className={s.sourTag}>
              Sour
            </span>
            <span className={s.arrow}>→</span>
            <span data-on={fix === "sweet" || undefined} className={s.sweetTag}>
              In tune
            </span>
          </div>
        )}
        {phase === "ready" && (
          <button type="button" className={s.start} onClick={() => void listen(r, true)}>
            <span className={s.speaker} aria-hidden>
              ♪
            </span>
            Tap to hear the first tune
            <small>One note is out of tune. Tap it as soon as it hits your ear.</small>
          </button>
        )}
      </div>

      <div className={s.foot}>
        <button type="button" className={s.replay} onClick={() => void listen(r, false)} disabled={phase !== "answer"} data-testid="sour-replay">
          ↺ Hear it again
        </button>
        <span className={s.hint}>{phase === "play" ? "Notes light up as they play" : "Tap a note you've heard"}</span>
      </div>
    </div>
  );
}
