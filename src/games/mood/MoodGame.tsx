"use client";

import { Spark } from "@/games/kit/Juice";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { audioNow, chime, freqOf, tone, unlockAudio } from "@/games/kit/audio";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps } from "@/platform/types";
import { type Answer, type Chord, createChords, LIVES, type Quality, ROUNDS, scoreAnswer } from "./logic";
import s from "./Mood.module.css";

type Phase = "ready" | "listen" | "answer" | "result";

/** Play a chord; returns how long until it has fully sounded (ms). */
function playChord(c: Chord): number {
  const t0 = audioNow() + 0.06;
  let at = t0;
  if (c.arpeggio) {
    c.notes.forEach((n, i) => tone(freqOf(n), { at: t0 + i * 0.32, dur: 0.5, gain: 0.32 }));
    at = t0 + c.notes.length * 0.32 + 0.1;
  }
  c.notes.forEach((n) => tone(freqOf(n), { at, dur: c.dur, gain: 0.26 }));
  return (at - t0) * 1000 + 350;
}

export function MoodGame({ seed, onFinish }: GameViewProps) {
  const chords = useMemo(() => createChords(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [results, setResults] = useState<Answer[]>([]);
  const [wave, setWave] = useState(0);
  const resultsRef = useRef<Answer[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const timers = useRef<number[]>([]);
  const chord = chords[index]!;
  const lives = LIVES - results.filter((r) => !r.right).length;

  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clear, []);

  const play = useCallback(async () => {
    await unlockAudio();
    if (!gameStart.current) gameStart.current = performance.now();
    setWave((w) => w + 1);
    setPhase((p) => (p === "answer" ? p : "listen"));
    const ms = playChord(chord);
    timers.current.push(
      window.setTimeout(() => {
        setPhase((p) => {
          if (p === "listen") askedAt.current = performance.now();
          return p === "listen" ? "answer" : p;
        });
      }, Math.max(250, ms - 600)),
    );
  }, [chord]);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ perfect: all.every((a) => a.right), score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [onFinish]);

  const answer = (q: Quality) => {
    if (phase !== "answer") return;
    const right = q === chord.quality;
    const streak = streakOf(resultsRef.current, (r) => r.right);
    const a = scoreAnswer(right, performance.now() - askedAt.current, streak);
    resultsRef.current = [...resultsRef.current, a];
    setResults(resultsRef.current);
    setPhase("result");
    chime(right);
    const out = resultsRef.current.filter((r) => !r.right).length >= LIVES || index + 1 >= ROUNDS;
    timers.current.push(
      window.setTimeout(
        () => {
          if (out) return finish();
          setIndex(index + 1);
          setPhase("listen");
        },
        right ? 900 : 1500,
      ),
    );
  };

  // Each new chord plays by itself once audio is unlocked.
  useEffect(() => {
    if (index > 0 && phase === "listen") void play();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "ready" && (e.key === " " || e.key === "Enter")) return void play();
      if (e.key === "ArrowLeft" || e.key === "1") answer("major");
      if (e.key === "ArrowRight" || e.key === "2") answer("minor");
      if (e.key.toLowerCase() === "r" && phase === "answer") void play();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase === "result" ? results[index] : undefined;
  const stageLabel = chord.arpeggio ? "Note by note, then together" : index >= 8 ? "Quick, and in any register" : "All at once, any voicing";

  return (
    <div className={s.game} data-nofx>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Chord"
        prompt={res ? <PointsLine points={res.points} parts={["100 right", `${res.speed} speed`]} silent multiplier={res.mult} missText={`It was ${chord.quality === "major" ? "bright (major)" : "dark (minor)"}`} /> : phase === "ready" ? "Sound on" : "Bright or dark?"}
        score={sumPoints(results)}
        timer={null}
      />
      <div className={s.lives} role="img" aria-label={`${lives} lives`}>
        {Array.from({ length: LIVES }, (_, i) => (
          <span key={i} data-lost={i >= lives || undefined} />
        ))}
        <span className={s.stage}>{stageLabel}</span>
      </div>
      <div className={s.stageBox} data-testid="mood-stage" data-answer={chord.quality} data-phase={phase} data-result={res ? (res.right ? "right" : "wrong") : undefined}>
            {res?.right && <Spark tone="good" sparks={14} spread={90} />}
        {phase === "ready" ? (
          <button type="button" className={s.start} onClick={() => void play()} autoFocus>
            <span className={s.speaker} aria-hidden>
              ♪
            </span>
            Tap to hear the first chord
          </button>
        ) : (
          <div className={s.waves} key={wave} data-playing={phase === "listen" || undefined}>
            {Array.from({ length: 9 }, (_, i) => (
              <span key={i} style={{ animationDelay: `${i * 70}ms` }} />
            ))}
          </div>
        )}
        {phase !== "ready" && (
          <button type="button" className={s.replay} onClick={() => void play()} disabled={phase !== "answer"}>
            ↺ Hear again
          </button>
        )}
      </div>
      <div className={s.choices}>
        {(["major", "minor"] as Quality[]).map((q) => (
          <button
            key={q}
            type="button"
            className={s.choice}
            data-q={q}
            data-state={res ? (q === chord.quality ? "right" : res.right ? undefined : "picked") : undefined}
            disabled={phase !== "answer"}
            onClick={() => answer(q)}
          >
            <span className={s.icon} aria-hidden>
              {q === "major" ? "☀" : "☾"}
            </span>
            <span className={s.word}>{q === "major" ? "Bright" : "Dark"}</span>
            <span className={s.sub}>{q === "major" ? "major" : "minor"}</span>
          </button>
        ))}
      </div>
      <p className={s.hint}>Major chords sound bright and settled, minor ones darker and sadder. ← / → to answer, R to hear again.</p>
    </div>
  );
}
