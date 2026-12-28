"use client";

import { type CSSProperties, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import beside from "@/games/headcount/beside.module.css";
import { GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { NumberPad, type PadKey } from "@/games/kit/numbersKit";
import { sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createNumbers, diff, type Level, scoreAnswer, showMs } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Digits.module.css";

type Phase = "show" | "type" | "right" | "wrong";
const NEXT_MS = 1100;
const OVER_MS = 2400;

/** At most five cards in a row, and rows as even as they get: 7 cards stand 4 + 3, not 5 + 2. */
const perRow = (n: number) => Math.ceil(n / Math.ceil(n / 5));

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

  useLayoutEffect(() => {
    if (level === 0) gameStart.current = performance.now();
    setPhase("show");
    setTyped("");
    sfx.flip();
    const id = window.setTimeout(() => {
      setPhase("type");
      sfx.whoosh();
    }, showMs(number.length));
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

  const type = (key: PadKey) => {
    if (phase !== "type") return;
    if (key === "ok") submit();
    else if (key === "back") setTyped((v) => v.slice(0, -1));
    else setTyped((v) => (v.length < number.length ? v + key : v));
  };

  const lastPoints = levels[levels.length - 1]?.points ?? 0;
  const done = phase === "right" || phase === "wrong";
  const result = done ? diff(number, typed) : [];
  const cols = perRow(number.length);
  return (
    <div className={s.game}>
      <GameHud
        round={number.length}
        label="Digits"
        prompt={phase === "show" ? "Remember it" : phase === "type" ? "What was the number?" : phase === "right" ? "Correct" : "Not quite"}
        score={sumPoints(levels)}
        timer={phase === "show" ? { key: `s${level}`, ms: showMs(number.length), tone: "accent" } : null}
      />

      <div className={k.duo}>
        <div className={`${k.stage} ${s.stage}`} data-phase={phase}>
          <div className={s.room}>
            {/* One place per digit. The number stands in them, falls apart, and yours goes in the same places. */}
            <div className={s.cards} style={{ "--cols": cols, "--rows": Math.ceil(number.length / cols) } as CSSProperties} key={level} data-phase={phase} {...(phase === "show" ? { role: "img", "aria-label": `Number: ${number}` } : {})}>
              {number.split("").map((d, i) => {
                const mine = typed[i];
                const state = done ? (result[i]?.ok ? "ok" : "no") : phase === "type" && i === typed.length ? "next" : undefined;
                return (
                  <span key={i} className={s.place} data-state={state} style={{ "--i": i } as CSSProperties}>
                    {phase === "show" ? (
                      <span className={s.card} data-shown>
                        {d}
                      </span>
                    ) : (
                      <>
                        {phase === "type" && (
                          <span className={s.dust} aria-hidden>
                            {Array.from({ length: 7 }, (_, n) => (
                              <i key={n} />
                            ))}
                          </span>
                        )}
                        {(mine !== undefined || done) && <span className={s.card}>{mine ?? "–"}</span>}
                        {state === "no" && <b className={s.fix}>{d}</b>}
                      </>
                    )}
                  </span>
                );
              })}
            </div>
            {/* The places are what you see; this is what you type in. No keyboard slides up on phones: the pad is there. */}
            {phase === "type" && (
              <input
                ref={inputRef}
                className={s.input}
                value={typed}
                onChange={(e) => setTyped(e.target.value.replace(/\D/g, "").slice(0, number.length))}
                inputMode="none"
                autoComplete="off"
                aria-label="Your answer"
              />
            )}
          </div>
          <p className={s.verdict} aria-live={done ? "polite" : "off"}>
            {phase === "right" ? (
              <>
                <b>+{lastPoints}</b> next: {number.length + 1} digits
              </>
            ) : phase === "wrong" ? (
              `You remembered ${number.length - 1} digits`
            ) : phase === "type" ? (
              `${typed.length} of ${number.length}`
            ) : (
              `${number.length} digits`
            )}
          </p>
          {phase === "right" && <Spark tone="good" sparks={18} spread={170} />}
        </div>
        <div className={`${s.pad} ${beside.roomy}`}>
          <NumberPad onKey={type} disabled={phase !== "type"} />
        </div>
      </div>
    </div>
  );
}
