"use client";

import { Spark } from "@/games/kit/Juice";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createNumbers, diff, type Level, scoreAnswer, showMs } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Digits.module.css";

type Phase = "show" | "type" | "right" | "wrong";
const NEXT_MS = 1100;
const OVER_MS = 2400;

export function DigitsGame({ seed, onFinish }: GameViewProps) {
  const numbers = useMemo(() => createNumbers(seed), [seed]);
  const [level, setLevel] = useState(0);
  const [phase, setPhase] = useState<Phase>("show");
  const [typed, setTyped] = useState("");
  const [levels, setLevels] = useState<Level[]>([]);
  const levelsRef = useRef<Level[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const number = numbers[level]!;

  useEffect(() => {
    if (level === 0) gameStart.current = performance.now();
    setPhase("show");
    setTyped("");
    const id = window.setTimeout(() => setPhase("type"), showMs(number.length));
    return () => window.clearTimeout(id);
  }, [level, number]);

  useEffect(() => {
    if (phase === "type") inputRef.current?.focus();
    if (phase === "right") {
      const id = window.setTimeout(() => setLevel((l) => l + 1), NEXT_MS);
      return () => window.clearTimeout(id);
    }
    if (phase === "wrong") {
      const id = window.setTimeout(() => {
        if (finished.current) return;
        finished.current = true;
        const all = levelsRef.current;
        onFinish({
          score: sumPoints(all),
          rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
          durationMs: Math.round(performance.now() - gameStart.current),
        });
      }, OVER_MS);
      return () => window.clearTimeout(id);
    }
  }, [phase, onFinish]);

  const submit = useCallback(() => {
    if (phase !== "type" || !typed.trim()) return;
    const r = scoreAnswer(number, typed);
    levelsRef.current = [...levelsRef.current, r];
    setLevels(levelsRef.current);
    setPhase(r.correct ? "right" : "wrong");
    if (r.correct) sfx.levelUp();
    else sfx.wrong();
  }, [phase, typed, number]);

  const lastPoints = levels[levels.length - 1]?.points ?? 0;
  return (
    <div className={s.game}>
      <GameHud
        round={number.length}
        label="Digits"
        prompt={phase === "show" ? "Remember it" : phase === "type" ? "What was the number?" : phase === "right" ? "Correct" : "Not quite"}
        score={sumPoints(levels)}
        timer={phase === "show" ? { key: `s${level}`, ms: showMs(number.length), tone: "accent" } : null}
      />

      <div className={s.stage} data-phase={phase}>
        {phase === "right" && <Spark tone="good" sparks={16} spread={110} />}
        {phase === "show" && (
          <div className={s.number} key={`n${level}`} aria-label={`Number: ${number}`}>
            {number.split("").map((d, i) => (
              <span key={i} className={s.digit} style={{ animationDelay: `${i * 35}ms` }}>
                {d}
              </span>
            ))}
          </div>
        )}
        {phase === "type" && (
          <form
            className={s.form}
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <input
              ref={inputRef}
              className={s.input}
              value={typed}
              onChange={(e) => setTyped(e.target.value.replace(/[^\d ]/g, ""))}
              inputMode="numeric"
              autoComplete="off"
              aria-label="Your answer"
              placeholder={"•".repeat(number.length)}
            />
            <button type="submit" className={s.go} disabled={!typed.trim()}>
              Submit
            </button>
          </form>
        )}
        {(phase === "right" || phase === "wrong") && (
          <div className={s.compare}>
            <div className={s.row}>
              <span className={s.rowLabel}>Number</span>
              <span className={`${s.mono} num`}>{number}</span>
            </div>
            <div className={s.row}>
              <span className={s.rowLabel}>You</span>
              <span className={`${s.mono} num`}>
                {diff(number, typed).map((d, i) => (
                  <span key={i} data-ok={d.ok}>
                    {d.digit}
                  </span>
                ))}
              </span>
            </div>
            <span className={s.verdict} data-ok={phase === "right"}>
              {phase === "right" ? `+${lastPoints} · next: ${number.length + 1} digits` : `You remembered ${number.length - 1} digits`}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
