"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { paint } from "@/components/play/palette";
import { audioNow, freqOf, pluck, unlockAudio } from "@/games/kit/audio";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { Glyph, MusicNote, sound, SoundStart } from "@/games/kit/sound-kit";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps } from "@/platform/types";
import { fx } from "@/platform/fx";
import { type Answer, type CountRound, createRounds, LIVES, MAX_ANSWER, MIN_ANSWER, NEAR_POINTS, ROUNDS, scoreAnswer } from "./logic";
import { Organ } from "./Organ";
import s from "./NoteCount.module.css";

type Phase = "ready" | "listen" | "answer" | "result";
const LEVELS = ["Nice and slow", "Quicker", "Repeats", "Some at once"];
/** The notes that fly out of the cube, each in its own colour. */
const PAINTS = [paint("gold"), paint("ice"), paint("pink"), paint("lime"), paint("orange"), paint("blue"), paint("ruby"), paint("green"), paint("amber")];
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
  /** The round whose notes are flying out, and how many of them so far. */
  const [reveal, setReveal] = useState(-1);
  const [counted, setCounted] = useState(0);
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
    if (a.near) fx("near");
    // Replay the burst: each note flies out of the cube in time, and the cube counts them.
    setCounted(0);
    later(250, () => {
      setReveal(index);
      playBurst(r);
    });
    r.notes.forEach((n, i) => later(330 + n.t, () => setCounted(i + 1)));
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
      if (phase === "ready" && (e.key === " " || e.key === "Enter")) {
        e.preventDefault();
        return void play(r);
      }
      const n = Number(e.key);
      if (n >= MIN_ANSWER && n <= MAX_ANSWER) answer(n);
      if (e.key.toLowerCase() === "r" && phase === "answer") void play(r);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase === "result" ? results[index] : undefined;
  const flying = !!res && reveal === index;

  return (
    <div className={s.game} data-nofx>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Burst"
        prompt={
          res ? (
            res.near ? (
              <PointsLine points={NEAR_POINTS} parts={[`so close, it was ${r.count}`]} multiplier={1} silent />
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
        lives={{ left: lives, total: LIVES }}
      />
      <div className={k.duo}>
        <div className={`${k.stage} ${sound.frame} ${s.board}`} data-tone={res ? (res.right ? "good" : res.near ? "near" : "bad") : undefined} data-testid="notecount-stage" data-count={r.count} data-phase={phase} data-result={res ? (res.right ? "right" : res.near ? "near" : "wrong") : undefined}>
          <Organ />
          <div className={`${s.hold} ${sound.wake}`} data-asleep={phase === "ready" || undefined}>
            {flying &&
              r.notes.map((n, i) => {
                const a = ((i / r.notes.length) * 360 - 90) * (Math.PI / 180);
                return (
                  <span key={i} className={s.fly} style={{ ...PAINTS[i % PAINTS.length], "--x": Math.cos(a).toFixed(3), "--y": Math.sin(a).toFixed(3), "--turn": `${((i * 37) % 40) - 20}deg`, animationDelay: `${n.t}ms` } as CSSProperties} aria-hidden>
                    <MusicNote />
                  </span>
                );
              })}
            <span className={s.rose} aria-hidden />
            <span className={s.cube} data-playing={phase === "listen" || undefined} aria-hidden>
              <i />
              <i />
              <span className={`${k.tile} ${s.face}`} data-tone={res ? (res.right ? "good" : res.near ? "near" : "bad") : "hero"}>
                {phase === "listen" ? (
                  <MusicNote className={s.inside} />
                ) : flying ? (
                  <b key={counted} className={s.tick}>
                    {counted || ""}
                  </b>
                ) : (
                  <b>?</b>
                )}
              </span>
            </span>
          </div>
          {phase === "ready" && <SoundStart title="Tap to hear the first burst" note="Two notes struck together count as two." onClick={() => void play(r)} />}
        </div>

        <div className={s.side}>
          <div className={s.pad}>
            {CHOICES.map((n) => (
              <button
                key={n}
                type="button"
                className={`${k.tile} ${s.key}`}
                data-testid={`notecount-${n}`}
                data-state={res ? (n === r.count ? "right" : n === res.guess ? "picked" : "rest") : undefined}
                data-tone={res ? (n === r.count ? "good" : n === res.guess ? (res.near ? "near" : "bad") : undefined) : undefined}
                data-on={(res && n === r.count) || undefined}
                data-dim={(res && n !== r.count && n !== res.guess) || undefined}
                disabled={phase !== "answer"}
                onClick={() => answer(n)}
              >
                {n}
              </button>
            ))}
          </div>
          <div className={sound.row}>
            <button type="button" className={k.quiet} onClick={() => void play(r)} disabled={phase !== "answer"}>
              <Glyph name="again" size={20} /> Hear again
            </button>
            <span className={k.chip}>{LEVELS[r.level]}</span>
          </div>
          <p className={`${k.hint} ${s.hint}`}>
            Two notes struck together count as two. Off by one still scores {NEAR_POINTS} and costs no life.<span className={k.keys}> Keys 2–9.</span>
          </p>
        </div>
      </div>
    </div>
  );
}
