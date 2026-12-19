"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import { comboLevel, sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createCards, labelFor, ROUND_MS, ROUNDS, scoreCall } from "./logic";
import s from "./Flipped.module.css";

const SHOW_RIGHT_MS = 750;
const SHOW_WRONG_MS = 1_500;

export function FlippedGame({ seed, onFinish }: GameViewProps) {
  const cards = useMemo(() => createCards(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [revealed, setRevealed] = useState(false);
  const answersRef = useRef<Answer[]>([]);
  const revealedRef = useRef(false);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const advance = useRef<number | null>(null);
  const card = cards[index]!;

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [onFinish]);

  const call = useCallback(
    (said: boolean | null) => {
      if (revealedRef.current || finished.current) return;
      const a = scoreCall(card, said, performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.correct));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      revealedRef.current = true;
      setRevealed(true);
      if (a.correct) sfx.correct(comboLevel(a.multiplier));
      else sfx.wrong();
      advance.current = window.setTimeout(
        () => {
          revealedRef.current = false;
          setRevealed(false);
          if (index + 1 < ROUNDS) setIndex(index + 1);
          else finish();
        },
        a.correct ? SHOW_RIGHT_MS : SHOW_WRONG_MS,
      );
    },
    [card, index, finish],
  );
  const callRef = useRef(call);
  callRef.current = call;

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => callRef.current(null), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index]);
  useEffect(() => () => void (advance.current && window.clearTimeout(advance.current)), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "1") callRef.current(false);
      if (e.key === "ArrowRight" || e.key === "2") callRef.current(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const a = revealed ? answers[index] : undefined;
  const [x0, y0, x1, y1] = card.country.box;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const half = Math.hypot(x1 - x0, y1 - y0) / 2;
  const pad = half * 0.06;
  // On reveal the shape turns back to its true orientation: unmirrored, north up.
  const t = revealed ? "rotate(0deg) scaleX(1)" : `rotate(${card.rotate}deg) scaleX(${card.mirrored ? -1 : 1})`;
  const streak = streakOf(answers, (x) => x.correct);

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          a ? (
            <span className={a.correct ? s.good : s.bad}>
              {a.correct ? `+${a.points}` : a.said === null ? "Time's up" : "Wrong call"} · it was {card.mirrored ? "mirrored" : "the real shape"}
            </span>
          ) : streak >= 2 ? (
            <span className={s.combo} key={streak}>
              {streak} in a row · × {comboMultiplier(streak).toFixed(1)}
            </span>
          ) : (
            "Real or mirrored?"
          )
        }
        score={sumPoints(answers)}
        timer={revealed ? null : { key: `t${index}`, ms: ROUND_MS }}
      />

      <div className={s.stage} data-state={a ? (a.correct ? "right" : "wrong") : "ask"}>
        <span className={s.name} key={`n${index}`}>{labelFor(card.country)}</span>
        <svg key={index} viewBox={`${cx - half - pad} ${cy - half - pad} ${(half + pad) * 2} ${(half + pad) * 2}`} className={s.shape} role="img" aria-label={`Silhouette of ${labelFor(card.country)}`} data-testid="flipped-shape" data-mirrored={card.mirrored}>
          <g style={{ transform: t, transformOrigin: `${cx}px ${cy}px` }} className={s.turn}>
            <path d={card.country.d} vectorEffect="non-scaling-stroke" />
          </g>
        </svg>
        {card.rotate !== 0 && !revealed && <span className={s.turned}>turned {Math.abs(card.rotate)}°</span>}
      </div>

      <div className={s.options}>
        {[false, true].map((m) => (
          <button
            key={String(m)}
            type="button"
            className={s.opt}
            data-state={a ? (m === card.mirrored ? "answer" : a.said === m ? "picked" : "dim") : "idle"}
            onPointerDown={(e) => {
              e.preventDefault();
              call(m);
            }}
            onClick={(e) => e.detail === 0 && call(m)}
          >
            <span className={s.key}>{m ? "→" : "←"}</span>
            <span className={s.icon} aria-hidden>{m ? "⇋" : "✓"}</span>
            {m ? "Mirrored" : "Real"}
          </button>
        ))}
      </div>
    </div>
  );
}
