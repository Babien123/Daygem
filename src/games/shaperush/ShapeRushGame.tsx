"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import { comboLevel, sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createDeck, GAME_MS, labelFor, PENALTY_MS, scorePick } from "./logic";
import s from "./ShapeRush.module.css";

export function ShapeRushGame({ seed, onFinish }: GameViewProps) {
  const deck = useMemo(() => createDeck(seed), [seed]);
  const [pos, setPos] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [frozen, setFrozen] = useState(false);
  const [last, setLast] = useState<{ side: 0 | 1; ok: boolean; name: string; n: number } | null>(null);
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const done = useRef(false);
  const frozenRef = useRef(false);
  const card = deck[pos % deck.length]!;

  useEffect(() => {
    shownAt.current = performance.now();
    const id = window.setTimeout(() => {
      if (done.current) return;
      done.current = true;
      const all = answersRef.current;
      onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: GAME_MS });
    }, GAME_MS);
    return () => window.clearTimeout(id);
  }, [onFinish]);

  const pick = useCallback(
    (side: 0 | 1) => {
      if (done.current || frozenRef.current) return;
      const now = performance.now();
      const a = scorePick(card, card.options[side], now - shownAt.current, streakOf(answersRef.current, (x) => x.correct));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setLast({ side, ok: a.correct, name: labelFor(card.country), n: answersRef.current.length });
      if (a.correct) {
        sfx.correct(comboLevel(a.multiplier));
        shownAt.current = now;
        setPos((p) => p + 1);
      } else {
        sfx.wrong();
        frozenRef.current = true;
        setFrozen(true);
        // Show the right answer for a beat, then move on.
        window.setTimeout(() => {
          frozenRef.current = false;
          setFrozen(false);
          shownAt.current = performance.now();
          setPos((p) => p + 1);
        }, PENALTY_MS);
      }
    },
    [card],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "1") pick(0);
      if (e.key === "ArrowRight" || e.key === "2") pick(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pick]);

  const streak = streakOf(answers, (x) => x.correct);
  const right = answers.filter((a) => a.correct).length;
  const [x0, y0, x1, y1] = card.country.box;
  const pad = Math.max(x1 - x0, y1 - y0) * 0.08;

  return (
    <div className={s.game}>
      <GameHud
        round={right}
        label="Named"
        prompt={
          frozen && last ? (
            <span className={s.bad}>It's {last.name}</span>
          ) : streak >= 2 ? (
            <span className={s.combo} key={streak}>
              {streak} in a row · × {comboMultiplier(streak).toFixed(1)}
            </span>
          ) : (
            "Which country?"
          )
        }
        score={sumPoints(answers)}
        timer={{ key: "run", ms: GAME_MS }}
      />

      <div className={s.stage} data-frozen={frozen || undefined}>
        <svg key={pos} viewBox={`${x0 - pad} ${y0 - pad} ${x1 - x0 + pad * 2} ${y1 - y0 + pad * 2}`} className={s.shape} role="img" aria-label="Country silhouette" data-testid="shaperush-shape" data-answer={card.country.name}>
          <path d={card.country.d} vectorEffect="non-scaling-stroke" />
        </svg>
        {last && (
          <span className={s.gain} key={`g${last.n}`} data-ok={last.ok || undefined}>
            {last.ok ? `+${answers[answers.length - 1]!.points}` : "combo lost"}
          </span>
        )}
      </div>

      <div className={s.options}>
        {card.options.map((o, k) => (
          <button
            key={`${pos}-${k}`}
            type="button"
            className={s.opt}
            data-state={frozen ? (o === card.country ? "answer" : "picked") : "idle"}
            onPointerDown={(e) => {
              e.preventDefault();
              pick(k as 0 | 1);
            }}
            onClick={(e) => e.detail === 0 && pick(k as 0 | 1)}
          >
            <span className={s.key}>{k === 0 ? "←" : "→"}</span>
            {labelFor(o)}
          </button>
        ))}
      </div>
    </div>
  );
}
