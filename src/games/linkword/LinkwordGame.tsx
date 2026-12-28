"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { WordsKeyboard } from "@/games/kit/words-Keyboard";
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
  }, [index]);

  // The field can only take focus once it is enabled again.
  useEffect(() => {
    if (phase === "ask") input.current?.focus({ preventScroll: true });
  }, [phase]);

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
    setShake((v) => v + 1);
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
    if (index + 1 < ROUNDS) {
      // All in one go: the next answer must never show, not even for a frame.
      setPhase("ask");
      setTyped("");
      setHints(0);
      return setIndex(index + 1);
    }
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
  const longest = Math.max(...p.clues.map((c) => compound(p, c).length));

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
            <Miss>The word was {p.answer}</Miss>
          )
        }
        score={sumPoints(results)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <div className={k.duo} data-even>
        <div
          className={`${k.stage} ${s.board}`}
          data-testid="linkword-board"
          data-answer={p.answer}
          data-phase={phase}
          data-solved={res ? res.solved : undefined}
          data-pos={p.pos}
          onClick={() => input.current?.focus({ preventScroll: true })}
          style={{ ["--n" as string]: len, ["--lit" as string]: value.length / len, ["--len" as string]: longest }}
        >
          {/* The three words are wired to the plate where you spell the fourth. Read it from the top: the plate lies under them
              when your word goes after theirs, and over them when it goes before. */}
          <div className={s.wired} key={index} inert={phase !== "ask"}>
            <svg className={s.wires} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
              {["M17 24C17 46 50 34 50 54", "M50 20V54", "M83 24C83 46 50 34 50 54", "M50 54V76"].map((d) => (
                <g key={d}>
                  <path d={d} className={s.halo} />
                  <path d={d} className={s.wire} />
                </g>
              ))}
              {/* Every letter you type sends a flash through them. */}
              {value.length > 0 && <path key={value.length} d="M17 24C17 46 50 34 50 54V76M50 20V54M83 24C83 46 50 34 50 54" className={s.pulse} />}
            </svg>
            <span className={s.node} aria-hidden />
            {p.clues.map((c, i) => (
              <span key={c} className={`${k.tile} ${s.clue}`} style={{ ["--i" as string]: i, ["--chars" as string]: Math.max(c.length, 4) }}>
                {c}
              </span>
            ))}
            <span className={s.plate} key={`p${shake}`} data-shake={shake > 0 || undefined}>
              {Array.from({ length: len }, (_, i) => (
                <span key={i} className={s.slot} data-filled={i < value.length || undefined} data-hint={i < hints || undefined} data-cursor={i === value.length || undefined}>
                  {value[i] ?? ""}
                </span>
              ))}
            </span>
          </div>

          {phase === "reveal" && (
            <ul className={s.joined}>
              {p.clues.map((c, i) => (
                <li key={c} className={s.row} data-pos={p.pos} style={{ ["--i" as string]: i }} aria-label={compound(p, c).toLowerCase()}>
                  <span className={s.half} data-part="clue">
                    {c}
                  </span>
                  <span className={s.half} data-part="answer">
                    {p.answer}
                  </span>
                  {res?.solved && (
                    <svg className={s.check} viewBox="0 0 24 24" aria-hidden>
                      <circle cx="12" cy="12" r="11" fill="#0f9e68" stroke="#9ff5cf" strokeWidth="1.6" />
                      <path d="M7 12.5l3.4 3.4L17 9" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </li>
              ))}
              {res?.solved && <Spark tone="great" sparks={24} spread={190} />}
            </ul>
          )}
          {/* A keyboard on a desk types here. A phone uses the keys below: its own keyboard would cover half the game. */}
          <input
            ref={input}
            className={s.input}
            value={typed}
            onChange={(e) => onType(e.target.value)}
            disabled={phase !== "ask"}
            aria-label="Type the missing word"
            inputMode="none"
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            data-testid="linkword-input"
          />
        </div>

        <div className={s.side} data-done={phase === "reveal" || undefined}>
          {/* The keys keep their place while you read the answer, so the board doesn't jump. */}
          <div className={s.controls} inert={phase !== "ask"}>
            <WordsKeyboard onLetter={(ch) => onType(typed + ch)} onBack={() => onType(typed.slice(0, -1))} />
            <div className={s.actions}>
              <button type="button" className={k.quiet} onClick={hint} disabled={hints >= len - 1}>
                Hint <small className={s.cost}>−{HINT_COST}</small>
              </button>
              <button type="button" className={k.quiet} onClick={() => finishRound(false)}>
                Skip
              </button>
            </div>
          </div>
          {phase === "reveal" && (
            <div className={s.after}>
              <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
                {index + 1 < ROUNDS ? "Next puzzle" : "See results"} <span aria-hidden>→</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
