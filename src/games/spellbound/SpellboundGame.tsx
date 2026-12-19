"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, diffSpan, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import s from "./Spellbound.module.css";

/** The right word with the tricky letters (where the player's pick went wrong) marked. */
function Marked({ right, against }: { right: string; against: string }) {
  const [a, b0] = diffSpan(right, against);
  const b = Math.min(right.length, Math.max(b0, a + 1));
  return (
    <>
      {right.slice(0, a)}
      <mark className={s.mark}>{right.slice(a, b)}</mark>
      {right.slice(b)}
    </>
  );
}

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
    setPhase("ask");
    const id = window.setTimeout(() => pickRef.current(null), ROUND_MS);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) return setIndex(index + 1);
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
      const k = Number(e.key);
      if (phase === "ask" && k >= 1 && k <= 4) pick(r.options[k - 1]!);
      if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pick, next, r]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const against = a?.picked && !a.right ? a.picked : r.word.wrong[0];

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
            <span className={s.bad}><MissSound />{a?.picked ? "Not quite" : "Time's up"} · it's {r.word.right}</span>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <div className={s.list} key={`o${index}`} data-testid="spellbound-list" data-answer={r.word.right} data-phase={phase}>
        {r.options.map((o, k) => {
          const state = phase === "ask" ? "idle" : o === r.word.right ? "answer" : o === a?.picked ? "picked" : "dim";
          return (
            <button key={o} type="button" className={s.opt} data-state={state} onClick={() => pick(o)} disabled={phase !== "ask"} style={{ animationDelay: `${k * 55}ms` }}>
              <span className={s.key}>{k + 1}</span>
              <span className={s.word}>{state === "answer" ? <Marked right={o} against={against} /> : o}</span>
              {state === "answer" && <span className={s.tick}>✓</span>}
              {state === "picked" && <span className={s.cross}>✕</span>}
            </button>
          );
        })}
      </div>
      <div className={s.tier} role="img" aria-label={`Difficulty ${r.word.tier} of 3`}>
        {[1, 2, 3].map((t) => (
          <span key={t} data-on={t <= r.word.tier} />
        ))}
      </div>
    </div>
  );
}
