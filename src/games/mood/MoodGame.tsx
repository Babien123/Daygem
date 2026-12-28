"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { audioNow, chime, freqOf, tone, unlockAudio } from "@/games/kit/audio";
import { GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { comboLevel } from "@/platform/sfx";
import { fx } from "@/platform/fx";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { Glyph, sound, SoundStart } from "@/games/kit/sound-kit";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps } from "@/platform/types";
import { type Answer, type Chord, createChords, LIVES, type Quality, ROUNDS, scoreAnswer } from "./logic";
import s from "./Mood.module.css";

type Phase = "ready" | "listen" | "answer" | "result";

/** `lit` when all three notes sound together; 0, 1, 2 are the notes one at a time, from the lowest. */
const ALL = 3;

/** Play a chord. Returns when its notes sound together and when it has fully sounded, in ms from now. */
function playChord(c: Chord): { together: number; ms: number } {
  const t0 = audioNow() + 0.06;
  let at = t0;
  if (c.arpeggio) {
    c.notes.forEach((n, i) => tone(freqOf(n), { at: t0 + i * 0.32, dur: 0.5, gain: 0.32 }));
    at = t0 + c.notes.length * 0.32 + 0.1;
  }
  c.notes.forEach((n) => tone(freqOf(n), { at, dur: c.dur, gain: 0.26 }));
  return { together: 60 + (at - t0) * 1000, ms: (at - t0) * 1000 + 350 };
}

/** Rays round the sun: long and short by turns. */
const RAYS = Array.from({ length: 18 }, (_, i) => {
  const a = (i / 18) * Math.PI * 2 + 0.1;
  const [c, d, l] = [Math.cos(a), Math.sin(a), i % 2 ? 40 : 25];
  const at = (r: number, side: number) => `${(c * r - d * side).toFixed(1)} ${(d * r + c * side).toFixed(1)}`;
  return `M${at(112, -9)}L${at(112 + l, 0)}L${at(112, 9)}Z`;
}).join("");
const CRATERS = [[46, -40, 13], [68, 14, 18], [34, 56, 10], [-22, -58, 11], [-56, -6, 20], [-26, 50, 14], [6, 4, 8]] as const;

function Sun() {
  return (
    <g>
      <path d={RAYS} className={s.rays} />
      <circle r={100} fill="url(#mood-sun)" stroke="#fff0b0" strokeWidth={3} />
      <path d="M-70 -46a84 84 0 0 1 54 -36" className={s.shine} />
    </g>
  );
}

function Moon() {
  return (
    <g>
      <circle r={122} className={s.halo} />
      <circle r={142} className={s.halo} opacity={0.5} />
      <circle r={100} fill="url(#mood-moon)" stroke="#e9edff" strokeWidth={3} />
      {CRATERS.map(([x, y, r]) => (
        <g key={`${x}`}>
          <circle cx={x} cy={y} r={r} fill="#5a62d8" />
          <path d={`M${x - r * 0.8} ${y + r * 0.5}a${r} ${r} 0 0 0 ${r * 1.6} 0`} fill="none" stroke="#c3cbff" strokeWidth={2.4} strokeLinecap="round" />
        </g>
      ))}
    </g>
  );
}

/** Half sun and half moon with the chord hanging on the line between them. Once you have answered it shows which it was. */
function Orb({ lit, was }: { lit: number; was?: Quality }) {
  return (
    <svg viewBox="-200 -190 400 380" className={s.orb} data-was={was} aria-hidden>
      <defs>
        <radialGradient id="mood-sun" cx="36%" cy="28%" r="82%">
          <stop offset="0" stopColor="#ffcd42" />
          <stop offset=".42" stopColor="#ffbd32" />
          <stop offset="1" stopColor="#ff7a2c" />
        </radialGradient>
        <radialGradient id="mood-moon" cx="68%" cy="28%" r="86%">
          <stop offset="0" stopColor="#bfc8ff" />
          <stop offset=".42" stopColor="#a5b1ff" />
          <stop offset="1" stopColor="#5a55e4" />
        </radialGradient>
        <clipPath id="mood-left">
          <rect x={-200} y={-200} width={200} height={400} />
        </clipPath>
        <clipPath id="mood-right">
          <rect x={0} y={-200} width={200} height={400} />
        </clipPath>
      </defs>
      <ellipse cx={4} cy={168} rx={104} ry={13} className={s.ground} />
      <g transform="rotate(9)">
        <circle cx={1} cy={9} r={101} className={s.under} />
        <g className={s.split}>
          <g clipPath="url(#mood-left)">
            <Sun />
          </g>
          <g clipPath="url(#mood-right)">
            <Moon />
          </g>
          <path d="M0 -122V122" className={s.seam} />
        </g>
        <g className={s.whole} data-on={was === "major" || undefined}>
          <Sun />
        </g>
        <g className={s.whole} data-on={was === "minor" || undefined}>
          <Moon />
        </g>
      </g>
      <g className={s.chord}>
        <path d="M21 66V-92" className={s.stemEdge} />
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(0 ${62 - i * 46})`}>
            <g className={s.note} data-on={lit === i || lit === ALL || undefined}>
              <circle r={42} className={s.ping} />
              <ellipse cy={6} rx={24} ry={16} transform="rotate(-20)" className={s.noteEdge} />
              <ellipse rx={24} ry={16} transform="rotate(-20)" className={s.noteBody} />
              <ellipse cx={-9} cy={-6} rx={8} ry={3.6} transform="rotate(-20)" fill="#fff" opacity={0.9} />
            </g>
          </g>
        ))}
        <path d="M21 56V-92" className={s.stem} />
      </g>
    </svg>
  );
}

function Face({ q }: { q: Quality }) {
  return (
    <svg viewBox="-34 -34 68 68" className={s.icon} aria-hidden>
      {q === "major" ? (
        <>
          <path d={Array.from({ length: 8 }, (_, i) => `M${(Math.cos((i * Math.PI) / 4) * 23).toFixed(1)} ${(Math.sin((i * Math.PI) / 4) * 23).toFixed(1)}L${(Math.cos((i * Math.PI) / 4) * 30).toFixed(1)} ${(Math.sin((i * Math.PI) / 4) * 30).toFixed(1)}`).join("")} stroke="#fff" strokeWidth={6} strokeLinecap="round" />
          <circle r={15} fill="#fff" />
        </>
      ) : (
        <path d="M8 -26a27 27 0 1 0 18 34a22 22 0 0 1 -18 -34z" fill="#fff" stroke="#fff" strokeWidth={3} strokeLinejoin="round" />
      )}
    </svg>
  );
}

export function MoodGame({ seed, onFinish }: GameViewProps) {
  const chords = useMemo(() => createChords(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [results, setResults] = useState<Answer[]>([]);
  const [picked, setPicked] = useState<Quality | null>(null);
  const [lit, setLit] = useState(-1);
  const resultsRef = useRef<Answer[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const timers = useRef<number[]>([]);
  /** The timers that light the notes: playing again starts them over. */
  const lights = useRef<number[]>([]);
  const chord = chords[index]!;
  const lives = LIVES - results.filter((r) => !r.right).length;

  const dark = () => {
    lights.current.forEach((t) => window.clearTimeout(t));
    lights.current = [];
    setLit(-1);
  };
  useEffect(
    () => () => {
      [...timers.current, ...lights.current].forEach((t) => window.clearTimeout(t));
    },
    [],
  );

  const play = useCallback(async () => {
    await unlockAudio();
    if (!gameStart.current) gameStart.current = performance.now();
    setPhase((p) => (p === "answer" ? p : "listen"));
    const { together, ms } = playChord(chord);
    dark();
    const light = (at: number, n: number) => lights.current.push(window.setTimeout(() => setLit(n), at));
    if (chord.arpeggio) chord.notes.forEach((_, i) => light(60 + i * 320, i));
    light(together, ALL);
    light(together + chord.dur * 700, -1);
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
    setPicked(q);
    setPhase("result");
    chime(right);
    // The chime is its own sound; the light behind the game hears about it here.
    fx(right ? "good" : "bad", right ? comboLevel(a.mult) : 0);
    const out = resultsRef.current.filter((r) => !r.right).length >= LIVES || index + 1 >= ROUNDS;
    timers.current.push(
      window.setTimeout(
        () => {
          if (out) return finish();
          setIndex(index + 1);
          setPicked(null);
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
      if (phase === "ready" && (e.key === " " || e.key === "Enter")) {
        e.preventDefault();
        return void play();
      }
      if (e.key === "ArrowLeft" || e.key === "1") answer("major");
      if (e.key === "ArrowRight" || e.key === "2") answer("minor");
      if (e.key.toLowerCase() === "r" && phase === "answer") void play();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase === "result" ? results[index] : undefined;
  const was = res ? chord.quality : undefined;
  const stageLabel = chord.arpeggio ? "Note by note, then together" : index >= 8 ? "Quick, and in any register" : "All at once, any voicing";

  return (
    <div className={s.game} data-nofx>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Chord"
        prompt={res ? <PointsLine points={res.points} parts={["100 right", `${res.speed} speed`]} silent multiplier={res.mult} missText={`It was ${chord.quality === "major" ? "bright (major)" : "dark (minor)"}`} /> : phase === "ready" ? "Sound on" : "Bright or dark?"}
        score={sumPoints(results)}
        lives={{ left: lives, total: LIVES }}
      />
      <div className={k.duo}>
        <div className={`${k.stage} ${sound.frame} ${s.board}`} data-tone={res ? (res.right ? "good" : "bad") : undefined} data-testid="mood-stage" data-answer={chord.quality} data-phase={phase} data-result={res ? (res.right ? "right" : "wrong") : undefined}>
          <span className={s.day} aria-hidden />
          <span className={s.night} aria-hidden />
          <span className={`${s.day} ${s.full}`} data-on={was === "major" || undefined} aria-hidden />
          <span className={`${s.night} ${s.full}`} data-on={was === "minor" || undefined} aria-hidden />
          <div className={`${s.hold} ${sound.wake}`} data-asleep={phase === "ready" || undefined}>
            <Orb lit={lit} was={was} />
          </div>
          {res?.right && <Spark tone="great" sparks={18} spread={150} />}
          {phase === "ready" ? <SoundStart title="Tap to hear the first chord" note="Bright like a sunny day, or dark like the night?" onClick={() => void play()} /> : <span className={`${k.chip} ${s.how}`}>{stageLabel}</span>}
        </div>
        <div className={s.side}>
          <div className={s.choices}>
            {(["major", "minor"] as Quality[]).map((q) => (
              <button
                key={q}
                type="button"
                className={`${k.tile} ${s.choice}`}
                style={{ "--n": q === "major" ? 0 : 1 } as CSSProperties}
                data-q={q}
                data-state={res ? (q === chord.quality ? "right" : q === picked ? "picked" : undefined) : undefined}
                data-on={(res && q === chord.quality) || undefined}
                data-wait={phase === "ready" || phase === "listen" || undefined}
                disabled={phase !== "answer"}
                onClick={() => answer(q)}
              >
                <Face q={q} />
                <span className={s.word}>{q === "major" ? "Bright" : "Dark"}</span>
                <span className={s.sub}>{q === "major" ? "major" : "minor"}</span>
              </button>
            ))}
          </div>
          <div className={sound.row}>
            <button type="button" className={k.quiet} onClick={() => void play()} disabled={phase !== "answer"}>
              <Glyph name="again" size={20} /> Hear again
            </button>
          </div>
          <p className={`${k.hint} ${k.keys} ${s.hint}`}>Major chords sound bright and settled, minor ones darker and sadder. ← / → to answer, R to hear again.</p>
        </div>
      </div>
    </div>
  );
}
