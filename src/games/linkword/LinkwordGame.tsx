"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps } from "@/platform/types";
import { compound } from "./data";
import { type Answer, createRounds, HINT_COST, normalise, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Linkword.module.css";

export function LinkwordGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"ask" | "reveal">("ask");
  const [typed, setTyped] = useState("");
  const [hints, setHints] = useState(0);
  const [shake, setShake] = useState(0);
  const [results, setResults] = useState<Answer[]>([]);
  const resultsRef = useRef<Answer[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const p = rounds[index]!;
  const len = p.answer.length;
  const value = (p.answer.slice(0, hints) + typed).slice(0, len);

  const finishRound = useCallback(
    (solved: boolean) => {
      if (phase !== "ask") return;
      const a = scoreAnswer(solved, performance.now() - shownAt.current, hints, streakOf(resultsRef.current, (x) => x.solved));
      resultsRef.current = [...resultsRef.current, a];
      setResults(resultsRef.current);
      setPhase("reveal");
    },
    [phase, hints],
  );

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    setPhase("ask");
    setTyped("");
    setHints(0);
    input.current?.focus({ preventScroll: true });
  }, [index]);

  useEffect(() => {
    if (phase !== "ask") return;
    const id = window.setTimeout(() => finishRound(false), ROUND_MS - (performance.now() - shownAt.current));
    return () => window.clearTimeout(id);
  }, [phase, finishRound]);

  const onType = (raw: string) => {
    if (phase !== "ask") return;
    const t = normalise(raw).slice(0, len - hints);
    if (t.length > typed.length) sfx.select(t.length);
    else if (t.length < typed.length) sfx.back();
    setTyped(t);
    const full = p.answer.slice(0, hints) + t;
    if (full.length < len) return;
    if (full === p.answer) return finishRound(true);
    setShake((k) => k + 1);
    sfx.wrong();
    window.setTimeout(() => setTyped(""), 260);
  };

  const hint = () => {
    if (phase !== "ask" || hints >= len - 1) return;
    const h = hints + 1;
    setHints(h);
    sfx.flip();
    setTyped((t) => (p.answer.slice(0, h) === (p.answer.slice(0, hints) + t).slice(0, h) ? t.slice(1) : ""));
    input.current?.focus({ preventScroll: true });
  };

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) return setIndex(index + 1);
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ perfect: all.every((a) => a.solved), score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    if (phase !== "reveal") return;
    const onKey = (e: KeyboardEvent) => e.key === "Enter" && next();
    const id = window.setTimeout(() => window.addEventListener("keydown", onKey), 150);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("keydown", onKey);
    };
  }, [phase, next]);

  const res = phase === "reveal" ? results[index] : undefined;
  const shown = phase === "reveal" ? p.answer : value;

  const slots = (tag: string) => (
    <span className={s.slots} key={`${tag}-${shake}`} data-shake={shake > 0 || undefined}>
      {Array.from({ length: len }, (_, k) => (
        <span key={k} className={s.slot} data-filled={k < shown.length || undefined} data-hint={(phase === "ask" && k < hints) || undefined} data-cursor={(phase === "ask" && k === value.length) || undefined}>
          {shown[k] ?? ""}
        </span>
      ))}
    </span>
  );

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Puzzle"
        prompt={
          phase === "ask" ? (
            p.pos === "end" ? "Which word goes after all three?" : "Which word goes before all three?"
          ) : res?.solved ? (
            <PointsLine points={res.points} parts={["200 word", `${res.speed} speed`, ...(res.hints ? [`−${res.hints * HINT_COST} hints`] : [])]} multiplier={res.multiplier} />
          ) : (
            <span className={s.bad}><MissSound />The word was {p.answer}</span>
          )
        }
        score={sumPoints(results)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <div className={s.board} data-testid="linkword-board" data-answer={p.answer} data-phase={phase} data-solved={res ? res.solved : undefined} onClick={() => input.current?.focus({ preventScroll: true })}>
        {p.clues.map((c, k) => (
          <div key={`${index}-${c}`} className={s.row} data-pos={p.pos} style={{ animationDelay: `${k * 80}ms` }}>
            {p.pos === "start" && slots(`a${k}`)}
            <span className={s.clue}>{c}</span>
            {p.pos === "end" && slots(`a${k}`)}
            {phase === "reveal" && <span className={s.word}>{compound(p, c).toLowerCase()}</span>}
          </div>
        ))}
        <input
          ref={input}
          className={s.input}
          value={typed}
          onChange={(e) => onType(e.target.value)}
          disabled={phase !== "ask"}
          aria-label="Type the missing word"
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          data-testid="linkword-input"
        />
      </div>
      {phase === "ask" ? (
        <div className={s.actions}>
          <button type="button" className={s.ghost} onClick={hint} disabled={hints >= len - 1}>
            Hint: next letter (−{HINT_COST})
          </button>
          <button type="button" className={s.ghost} onClick={() => finishRound(false)}>
            Skip
          </button>
        </div>
      ) : (
        <div className={s.actions}>
          <span className={s.note}>{res?.solved ? "All three are real words." : "Skipped words score nothing but keep you moving."}</span>
          <button type="button" className={s.next} onClick={next}>
            {index + 1 < ROUNDS ? "Next puzzle" : "See results"} →
          </button>
        </div>
      )}
    </div>
  );
}
