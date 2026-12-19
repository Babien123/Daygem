"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { audioNow, freqOf, pluck, unlockAudio } from "@/games/kit/audio";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps } from "@/platform/types";
import { type Answer, type CountRound, createRounds, LIVES, MAX_ANSWER, MIN_ANSWER, NEAR_POINTS, ROUNDS, scoreAnswer } from "./logic";
import s from "./NoteCount.module.css";

type Phase = "ready" | "listen" | "answer" | "result";
const LEVELS = ["Nice and slow", "Quicker", "Repeats", "Some at once"];
const CHOICES = Array.from({ length: MAX_ANSWER - MIN_ANSWER + 1 }, (_, k) => MIN_ANSWER + k);

function playBurst(r: CountRound): number {
  const t0 = audioNow() + 0.08;
  for (const n of r.notes) pluck(freqOf(n.pitch), { at: t0 + n.t / 1000, dur: 0.22, gain: 0.24 });
  return 80 + r.length + 220;
}

export function NoteCountGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [results, setResults] = useState<Answer[]>([]);
  const [wave, setWave] = useState(0);
  const [reveal, setReveal] = useState(-1);
  const resultsRef = useRef<Answer[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const timers = useRef<number[]>([]);
  const r = rounds[index]!;
  const lives = LIVES - results.filter((a) => !a.right && !a.near).length;

  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clear, []);
  const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms));

  const play = useCallback(async (round: CountRound) => {
    await unlockAudio();
    if (!gameStart.current) gameStart.current = performance.now();
    setWave((w) => w + 1);
    setPhase((p) => (p === "answer" ? p : "listen"));
    const ms = playBurst(round);
    later(ms, () =>
      setPhase((p) => {
        if (p === "listen") askedAt.current = performance.now();
        return p === "listen" ? "answer" : p;
      }),
    );
  }, []);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [onFinish]);

  const answer = (guess: number) => {
    if (phase !== "answer") return;
    clear();
    const a = scoreAnswer(guess, r.count, performance.now() - askedAt.current, streakOf(resultsRef.current, (x) => x.right));
    resultsRef.current = [...resultsRef.current, a];
    setResults(resultsRef.current);
    setPhase("result");
    // Replay the burst while each note pops onto the roll in time.
    later(250, () => {
      setReveal(index);
      playBurst(r);
    });
    const lost = resultsRef.current.filter((x) => !x.right && !x.near).length >= LIVES;
    const out = lost || index + 1 >= ROUNDS;
    later(250 + r.length + (a.right ? 800 : 1300), () => {
      if (out) return finish();
      setIndex(index + 1);
      setPhase("listen");
      void play(rounds[index + 1]!);
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "ready" && (e.key === " " || e.key === "Enter")) return void play(r);
      const n = Number(e.key);
      if (n >= MIN_ANSWER && n <= MAX_ANSWER) answer(n);
      if (e.key.toLowerCase() === "r" && phase === "answer") void play(r);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase === "result" ? results[index] : undefined;
  const pitches = r.notes.map((n) => n.pitch);
  const pLo = Math.min(...pitches);
  const pHi = Math.max(...pitches, pLo + 6);

  return (
    <div className={s.game} data-nofx>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Burst"
        prompt={
          res ? (
            res.near ? (
              <span className={s.near}>
                So close · it was {r.count} · +{NEAR_POINTS}
              </span>
            ) : (
              <PointsLine points={res.points} parts={["100 exact", `${res.speed} speed`]} multiplier={res.mult} missText={`It was ${r.count}`} />
            )
          ) : phase === "ready" ? (
            "Sound on"
          ) : (
            "How many notes?"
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

      <div className={s.stage} data-testid="notecount-stage" data-count={r.count} data-phase={phase} data-result={res ? (res.right ? "right" : res.near ? "near" : "wrong") : undefined}>
        {phase === "ready" ? (
          <button type="button" className={s.start} onClick={() => void play(r)} autoFocus>
            <span className={s.icon} aria-hidden>
              ♪
            </span>
            Tap to hear the first burst
          </button>
        ) : res && reveal === index ? (
          <div className={s.roll} aria-hidden>
            {r.notes.map((n, k) => (
              <span
                key={k}
                className={s.ball}
                style={{
                  left: `${8 + (n.t / Math.max(1, r.length)) * 84}%`,
                  bottom: `${14 + ((n.pitch - pLo) / Math.max(1, pHi - pLo)) * 64}%`,
                  animationDelay: `${n.t}ms`,
                }}
              />
            ))}
            <span className={s.big} style={{ animationDelay: `${r.length + 150}ms` }}>
              {r.count}
            </span>
          </div>
        ) : (
          <div className={s.orb} key={wave} data-playing={phase === "listen" || undefined} data-result={res ? (res.right ? "right" : "wrong") : undefined} aria-hidden>
            <span />
            <span />
            <span />
          </div>
        )}
        {phase === "answer" && (
          <button type="button" className={s.again} onClick={() => void play(r)}>
            ↺ Hear again
          </button>
        )}
      </div>

      <div className={s.pad}>
        {CHOICES.map((n) => (
          <button
            key={n}
            type="button"
            className={s.key}
            data-testid={`notecount-${n}`}
            data-state={res ? (n === r.count ? "right" : n === res.guess ? "picked" : undefined) : undefined}
            disabled={phase !== "answer"}
            onClick={() => answer(n)}
          >
            {n}
          </button>
        ))}
      </div>
      <p className={s.hint}>Two notes struck together count as two. Off by one still scores {NEAR_POINTS} and costs no life. Keys 2–9.</p>
    </div>
  );
}
