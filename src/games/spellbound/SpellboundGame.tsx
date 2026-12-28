"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, diffSpan, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import s from "./Spellbound.module.css";

/** The letters of a word, with the tricky ones marked: where it differs from the spelling it is held against. */
function Marked({ word, against }: { word: string; against: string }) {
  const [a, b0] = diffSpan(word, against);
  const b = Math.min(word.length, Math.max(b0, a + 1));
  return (
    <>
      {word.slice(0, a)}
      <mark className={s.mark}>{word.slice(a, b)}</mark>
      {word.slice(b)}
    </>
  );
}

/** Four-pointed stars on a ring, and the lines between every fifth of them: a magic circle. */
const RUNES = Array.from({ length: 12 }, (_, i) => {
  const t = (i / 12) * Math.PI * 2;
  return [Math.round(Math.cos(t) * 1000) / 10, Math.round(Math.sin(t) * 1000) / 10] as const;
});
const STAR = "M0-9Q0 0 9 0Q0 0 0 9Q0 0-9 0Q0 0 0-9Z";

export function SpellboundGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"ask" | "reveal">("ask");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;

  const pick = useCallback(
    (o: string | null) => {
      if (phase !== "ask") return;
      const a = scoreAnswer(r, o, performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.right));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
    },
    [phase, r],
  );
  // The round timer is set when the round starts; it must call the latest pick, not the one from that
  // render (whose phase is still the previous round's "reveal", so the timeout would silently do nothing).
  const pickRef = useRef(pick);
  pickRef.current = pick;

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => pickRef.current(null), ROUND_MS);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      // Both at once: with the old phase the new word would show its answer for a frame.
      setPhase("ask");
      return setIndex(index + 1);
    }
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({ perfect: all.every((a) => a.right), score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    if (phase !== "reveal") return;
    const id = window.setTimeout(next, answersRef.current[index]?.right ? 1200 : 2400);
    return () => window.clearTimeout(id);
  }, [phase, next, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (phase === "ask" && n >= 1 && n <= 4) pick(r.options[n - 1]!);
      if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pick, next, r]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const against = a?.picked && !a.right ? a.picked : r.word.wrong[0];

  const longest = Math.max(...r.options.map((o) => o.length));

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Word"
        prompt={
          phase === "ask" ? (
            "Which one is spelled right?"
          ) : a?.right ? (
            <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <Miss>{`${a?.picked ? "Not quite" : "Time's up"} · it's ${r.word.right}`}</Miss>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <div className={`${k.stage} ${s.board}`} data-result={a ? (a.right ? "right" : "wrong") : undefined} style={{ ["--chars" as string]: longest }}>
        {/* The circle turns one notch for every word. */}
        <svg className={s.circle} viewBox="-130 -130 260 260" aria-hidden>
          <g style={{ transform: `rotate(${index * 30}deg)` }}>
            <circle r="122" />
            <circle r="106" strokeDasharray="2 7" />
            {RUNES.map(([x, y], i) => (
              <path key={i} d={STAR} transform={`translate(${x * 1.14} ${y * 1.14}) scale(${i % 3 ? 0.55 : 1})`} className={s.star} />
            ))}
          </g>
          <g style={{ transform: `rotate(${index * -30}deg)` }}>
            <circle r="88" />
            <path d={`M${[0, 4, 8].map((i) => RUNES[i]!.map((v) => v * 0.88).join(" ")).join("L")}ZM${[2, 6, 10].map((i) => RUNES[i]!.map((v) => v * 0.88).join(" ")).join("L")}Z`} />
            <circle r="44" />
          </g>
        </svg>
        <div className={s.tier} role="img" aria-label={`Difficulty ${r.word.tier} of 3`}>
          {[1, 2, 3].map((t) => (
            <svg key={t} viewBox="-10 -10 20 20" data-on={t <= r.word.tier || undefined} aria-hidden>
              <path d={STAR} />
            </svg>
          ))}
        </div>
        <div className={s.list} key={`o${index}`} data-testid="spellbound-list" data-answer={r.word.right} data-phase={phase}>
          {r.options.map((o, i) => {
            const state = phase === "ask" ? "idle" : o === r.word.right ? "answer" : o === a?.picked ? "picked" : "dim";
            return (
              <div key={o} className={s.lay} style={{ ["--i" as string]: i }}>
                <button type="button" className={`${k.tile} ${s.plank}`} data-state={state} data-tone={state === "answer" ? "good" : state === "picked" ? "bad" : undefined} onClick={() => pick(o)} disabled={phase !== "ask"}>
                  <span className={`${k.keycap} ${s.key}`}>{i + 1}</span>
                  <span className={s.word}>{state === "answer" ? <Marked word={o} against={against} /> : state === "picked" ? <Marked word={o} against={r.word.right} /> : o}</span>
                  {state === "answer" && (
                    <>
                      <svg className={s.check} viewBox="0 0 24 24" aria-hidden>
                        <circle cx="12" cy="12" r="11" fill="#e9fff4" />
                        <path d="M6.8 12.6l3.5 3.5 7-7.6" fill="none" stroke="#0a8a55" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      {a?.right && <Spark tone="great" sparks={22} spread={190} />}
                      {a?.right && [0, 1, 2, 3].map((v) => (
                        <svg key={v} className={s.twinkle} data-v={v} viewBox="-10 -10 20 20" aria-hidden>
                          <path d={STAR} fill="#fff" />
                        </svg>
                      ))}
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
