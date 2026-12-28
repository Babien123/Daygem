"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type HueId, paint } from "@/components/play/palette";
import { audioClock, bass, chime, freqOf, pad, tone, unlockAudio } from "@/games/kit/audio";
import { GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { Glyph, sound, SoundStart } from "@/games/kit/sound-kit";
import { hz } from "@/games/kit/sound-voices";
import k from "@/games/kit/Stage.module.css";
import { fx } from "@/platform/fx";
import type { GameViewProps } from "@/platform/types";
import { type Answer, beatMs, createRounds, LIVES, ROUNDS, scoreAnswer, type SourRound, tuneMs } from "./logic";
import s from "./Sour.module.css";

type Phase = "ready" | "play" | "answer" | "result";
const LEAD_MS = 350;
const LEVELS = ["Long notes", "A few quick ones", "Busy tunes"];
/** The roll has a lane for each degree of the scale the tunes use, 0 to 9. */
const LANES = 10;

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
      let at = -1;
      if (now >= zero) for (let i = 0; i < round.notes.length; i++) if (round.notes[i]!.t * b <= t) at = i;
      if (at !== last) {
        last = at;
        setCur(at);
        setHeardUpTo((h) => Math.max(h, at));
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
    if (!right) {
      chime(false);
      fx("bad");
    }
    // Play the sour version, then the sweet one, with the note before it for context.
    void unlockAudio().then((c) => {
      const { toAudio } = audioClock(c);
      const prev = r.notes[r.wrong - 1]!;
      const chord = r.chords.find((ch) => r.notes[r.wrong]!.t >= ch.t && r.notes[r.wrong]!.t < ch.t + ch.dur)!;
      const t0 = performance.now() + 500;
      for (const [i, semi] of [r.notes[r.wrong]!.semi, r.rightSemi].entries()) {
        const at = t0 + i * 1300;
        pad(hz(chord.semis), { at: toAudio(at), dur: 1.1, gain: 0.045 });
        tone(freqOf(prev.semi), { at: toAudio(at), dur: 0.4, gain: 0.26 });
        tone(freqOf(semi), { at: toAudio(at + 420), dur: 0.7, gain: 0.3 });
        later(at - performance.now() + 400, () => setFix(i === 0 ? "sour" : "sweet"));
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
      <GameHud round={index + 1} rounds={ROUNDS} label="Tune" prompt={prompt} score={sumPoints(results)} lives={{ left: lives, total: LIVES }} />

      <div
        className={`${k.stage} ${sound.frame} ${s.board}`}
        data-tone={res ? (res.right ? "good" : "bad") : undefined}
        data-testid="sour-stage"
        data-phase={phase}
        data-wrong={r.wrong}
        data-result={res ? (res.right ? "right" : "wrong") : undefined}
      >
        <div className={`${s.paper} ${sound.wake}`} data-asleep={phase === "ready" || undefined}>
          <Keyboard />
          <div className={s.roll} style={{ "--n": r.notes.length } as CSSProperties}>
            {r.notes.map((n, i) => {
              const heard = i <= heardUpTo;
              const sour = !!res && i === r.wrong;
              const state = res ? (sour ? "answer" : i === picked ? "picked" : "dim") : undefined;
              const hue: HueId = state === "picked" ? "ruby" : "pink";
              const y = (1 - (n.deg + 0.5) / LANES) * 100;
              const w = n.dur >= 1.5 ? 92 : n.dur >= 1 ? 76 : 54;
              return (
                <button
                  key={i}
                  type="button"
                  className={s.col}
                  style={paint(hue)}
                  data-testid={`sour-note-${i}`}
                  data-heard={heard || undefined}
                  data-now={i === cur || undefined}
                  data-state={state}
                  disabled={!heard || phase === "result" || phase === "ready"}
                  aria-label={`Note ${i + 1}`}
                  onClick={() => answer(i)}
                >
                  <span className={s.lane}>
                    <span className={s.pill} data-on={(sour && fix === "sweet") || undefined} style={{ top: `${y}%`, width: `${w}%` }} />
                    {/* What was really played, a step beside the note it should have been. */}
                    {sour && (
                      <span className={s.sour} data-on={fix === "sour" || undefined} data-off={fix === "sweet" || undefined} style={{ ...paint("lime"), top: `${y + (wrongNote.semi > r.rightSemi ? -5 : 5)}%`, width: `${w}%` }}>
                        <Spikes />
                      </span>
                    )}
                    {sour && res.right && <Spark tone="great" sparks={16} spread={110} />}
                  </span>
                  <span className={s.num}>{i + 1}</span>
                </button>
              );
            })}
          </div>
        </div>
        {res && (
          <div className={s.fix} data-low={wrongNote.deg > 4 || undefined} aria-live="polite">
            <span className={s.tag} style={paint("lime")} data-on={fix === "sour" || undefined}>
              Sour
            </span>
            <svg viewBox="0 0 24 24" width={22} height={22} aria-hidden>
              <path d="M4 12h15M13 5.5l6.5 6.5l-6.5 6.5" fill="none" stroke="#fff" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className={s.tag} style={paint("pink")} data-on={fix === "sweet" || undefined}>
              In tune
            </span>
          </div>
        )}
        {phase === "ready" && <SoundStart title="Tap to hear the first tune" note="One note is out of tune. Tap it as soon as it hits your ear." onClick={() => void listen(r, true)} />}
      </div>

      <div className={sound.row}>
        <button type="button" className={k.quiet} onClick={() => void listen(r, false)} disabled={phase !== "answer"} data-testid="sour-replay">
          <Glyph name="again" size={20} /> Hear it again
        </button>
        <span className={k.chip}>{LEVELS[r.level]}</span>
        <p className={`${k.hint} ${s.hint}`}>
          {phase === "play" ? "Notes light up as they play." : "Tap a note you've heard."}
          <span className={k.keys}> R plays it again.</span>
        </p>
      </div>
    </div>
  );
}

/** Piano keys along the edge of the roll, one for each lane. */
function Keyboard() {
  return (
    <svg className={s.keyboard} viewBox="0 0 50 400" preserveAspectRatio="none" aria-hidden>
      {Array.from({ length: LANES }, (_, i) => (
        <rect key={i} x={0} y={i * 40 + 1} width={49} height={38} rx={5} fill="#efe8ff" />
      ))}
      {/* Between E and F, and between B and C, there is no black key. */}
      {[1, 2, 4, 5, 6, 8, 9].map((i) => (
        <rect key={i} x={0} y={i * 40 - 12} width={28} height={24} rx={4} fill="#5a2fd0" />
      ))}
    </svg>
  );
}

function Spikes() {
  return (
    <svg viewBox="-70 -48 140 96" className={s.spikes} aria-hidden>
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2 + 0.26;
        const [x, y] = [Math.cos(a), Math.sin(a)];
        return <path key={i} d={`M${(x * 42 - y * 5).toFixed(1)} ${(y * 25 + x * 5).toFixed(1)}L${(x * (i % 2 ? 66 : 58)).toFixed(1)} ${(y * (i % 2 ? 46 : 38)).toFixed(1)}L${(x * 42 + y * 5).toFixed(1)} ${(y * 25 - x * 5).toFixed(1)}Z`} />;
      })}
    </svg>
  );
}
