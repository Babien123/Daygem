"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { paint } from "@/components/play/palette";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { isPlayable } from "@/games/kit/words-extra";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createWeave, ROUND_MS, ROUNDS, scoreRound, solves, split } from "./logic";
import { Strand } from "./Strand";
import s from "./Weave.module.css";

type Phase = "play" | "solved" | "missed";

export function WeaveGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createWeave(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("play");
  /** Lifted tile indices, in the order they were lifted (Backspace drops the last). */
  const [lifted, setLifted] = useState<number[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const [bursts, burst] = useBursts();
  const r = rounds[index]!;
  const liftedSet = useMemo(() => new Set(lifted), [lifted]);
  const [up, down] = split(r.letters, liftedSet);
  const n = r.letters.length;

  const finishRound = useCallback(
    (solved: boolean, set: ReadonlySet<number>) => {
      if (answersRef.current.length > index) return;
      const words = solved ? split(r.letters, set) : null;
      const a = scoreRound(solved, performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.solved), words);
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase(solved ? "solved" : "missed");
      if (solved) {
        burst({ x: 50, y: 50, tone: a.multiplier >= 1.3 ? "great" : "good", sparks: 22, spread: 170 });
        window.setTimeout(() => sfx.solved(), 120);
      } else {
        // Show the intended split.
        setLifted(r.mask.flatMap((m, i) => (m ? [i] : [])));
      }
    },
    [r, burst, index],
  );

  const setAndCheck = useCallback(
    (nextLifted: number[]) => {
      setLifted(nextLifted);
      const set = new Set(nextLifted);
      if (solves(r.letters, set)) finishRound(true, set);
    },
    [r, finishRound],
  );

  const toggle = useCallback(
    (i: number) => {
      if (phase !== "play") return;
      if (liftedSet.has(i)) {
        sfx.back();
        setAndCheck(lifted.filter((x) => x !== i));
      } else {
        sfx.select(lifted.length);
        setAndCheck([...lifted, i]);
      }
    },
    [phase, lifted, liftedSet, setAndCheck],
  );

  // Typing lifts the next matching letter to the right of the last lifted one (so you can type the upper word).
  const typeLetter = useCallback(
    (ch: string) => {
      if (phase !== "play") return;
      const after = lifted.length ? Math.max(...lifted) : -1;
      let i = -1;
      for (let j = after + 1; j < n; j++) if (r.letters[j] === ch && !liftedSet.has(j)) { i = j; break; }
      if (i < 0) for (let j = 0; j < n; j++) if (r.letters[j] === ch && !liftedSet.has(j)) { i = j; break; }
      if (i < 0) return;
      sfx.select(lifted.length);
      setAndCheck([...lifted, i]);
    },
    [phase, lifted, liftedSet, n, r, setAndCheck],
  );
  const dropLast = useCallback(() => {
    if (phase !== "play" || !lifted.length) return;
    sfx.back();
    setLifted(lifted.slice(0, -1));
  }, [phase, lifted]);
  const reset = useCallback(() => {
    if (phase !== "play" || !lifted.length) return;
    sfx.whoosh();
    setLifted([]);
  }, [phase, lifted]);
  const giveUp = useCallback(() => {
    if (phase !== "play") return;
    finishRound(false, liftedSet);
  }, [phase, finishRound, liftedSet]);

  const timeoutRef = useRef(() => {});
  timeoutRef.current = () => {
    if (phase === "play") finishRound(false, liftedSet);
  };
  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => timeoutRef.current(), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index]);

  const next = useCallback(() => {
    if (phase === "play") return;
    if (index + 1 < ROUNDS) {
      setPhase("play");
      setLifted([]);
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({
      score: sumPoints(all),
      rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
      durationMs: Math.round(performance.now() - gameStart.current),
      perfect: all.every((a) => a.solved),
    });
  }, [phase, index, onFinish]);

  useEffect(() => {
    if (phase === "play") return;
    const id = window.setTimeout(next, phase === "solved" ? 1700 : 3200);
    return () => window.clearTimeout(id);
  }, [phase, next]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (phase !== "play") {
        if (e.key === "Enter") next();
        return;
      }
      if (e.key === "Backspace") return void (e.preventDefault(), dropLast());
      if (e.key === "Escape") return void reset();
      if (/^[a-zA-Z]$/.test(e.key)) typeLetter(e.key.toUpperCase());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, next, dropLast, reset, typeLetter]);

  const a = phase !== "play" ? answers[index] : undefined;
  let prompt: ReactNode = <span className={s.ask}>Lift one word out</span>;
  if (a?.solved) prompt = <PointsLine points={a.points} parts={["100 untangled", ...(a.speed ? [`${a.speed} speed`] : [])]} multiplier={a.multiplier} />;
  else if (a)
    prompt = (
      <Miss>
        It was {r.a} + {r.b}
      </Miss>
    );

  const upOk = phase !== "missed" && up.length >= 3 && isPlayable(up);
  const downOk = phase !== "missed" && down.length >= 3 && isPlayable(down);
  /** The word on one rope, as a plate at its side of the board. */
  const plate = (side: "up" | "down", ok: boolean) => (
    <div className={`${k.tile} ${s.word}`} data-side={side} data-tone={ok ? "good" : side === "up" ? "hero" : undefined} data-ok={ok || undefined} data-empty={!(side === "up" ? up : down) || undefined} style={side === "down" && !ok ? paint("ice") : undefined}>
      <span className="sr-only">{side === "up" ? "Upper" : "Lower"}</span>
      <span className={s.spell} data-testid={`weave-${side}`}>
        {[...r.letters].map((ch, i) => liftedSet.has(i) === (side === "up") && <span key={i}>{ch}</span>)}
      </span>
      {ok && (
        <span className={s.check} aria-hidden>
          <svg viewBox="0 0 20 20">
            <path d="M4.5 10.5l3.6 3.7 7.4-8.2" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      )}
    </div>
  );

  return (
    <div className={s.game} data-testid="weave" data-phase={phase} data-round={index} data-mask={r.mask.map((m) => (m ? 1 : 0)).join("")}>
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={sumPoints(answers)} timer={phase === "play" ? { key: `w${index}`, ms: ROUND_MS, tone: "accent" } : null} />

      <div className={`${k.stage} ${s.board}`} data-state={phase}>
        {plate("up", upOk)}
        <Strand key={index} letters={r.letters} lifted={liftedSet} apart={phase !== "play"} onTap={toggle} />
        {plate("down", downOk)}
        <Bursts bursts={bursts} />
      </div>

      <div className={s.foot}>
        {phase === "play" ? (
          <>
            <button type="button" className={k.quiet} onClick={reset} disabled={!lifted.length}>
              Reset
            </button>
            <button type="button" className={k.quiet} onClick={giveUp}>
              Give up
            </button>
          </>
        ) : (
          <button type="button" className={k.next} ref={focusNoScroll} onClick={next}>
            {index + 1 < ROUNDS ? "Next" : "See results"} <span aria-hidden>→</span>
          </button>
        )}
      </div>
      <p className={`${k.hint} ${s.hint}`}>
        Tap a letter to lift it<span className={k.keys}>, or type the upper word</span>. Both ropes must read as a real word.
      </p>
    </div>
  );
}
