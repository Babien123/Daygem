"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnswerMap } from "@/games/kit/AnswerMap";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { Miss } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import { SlabView } from "@/games/kit/Slab";
import m from "@/games/kit/MapBoard.module.css";
import k from "@/games/kit/Stage.module.css";
import type { Country } from "@/games/landmass/logic";
import { comboLevel, sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createDeck, GAME_MS, labelFor, PENALTY_MS, scorePick } from "./logic";
import s from "./ShapeRush.module.css";

export function ShapeRushGame({ seed, theme, onFinish }: GameViewProps) {
  const deck = useMemo(() => createDeck(seed, theme), [seed, theme]);
  const [pos, setPos] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [frozen, setFrozen] = useState(false);
  const [last, setLast] = useState<{ side: 0 | 1; ok: boolean; name: string; n: number; country: Country } | null>(null);
  const [bursts, burst] = useBursts();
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
      onFinish({ perfect: all.every((a) => a.correct) && all.length >= 10, score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: GAME_MS });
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
      setLast({ side, ok: a.correct, name: labelFor(card.country), n: answersRef.current.length, country: card.country });
      if (a.correct) {
        burst({ x: side === 0 ? 30 : 70, y: 38, tone: a.multiplier >= 1.5 ? "great" : "good", label: `+${a.points}`, sparks: 12, spread: 70 });
        sfx.correct(comboLevel(a.multiplier));
        shownAt.current = now;
        setPos((p) => p + 1);
      } else {
        sfx.wrong();
        if (streakOf(answersRef.current.slice(0, -1), (x) => x.correct) >= 2) burst({ x: 50, y: 12, tone: "bad", label: "Combo lost", sparks: 0 });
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
    [card, burst],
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

  return (
    <div className={m.game}>
      <GameHud
        round={right}
        label="Named"
        prompt={frozen && last ? <Miss silent>It&apos;s {last.name}</Miss> : <>Which <b className={s.what}>country</b>?</>}
        score={sumPoints(answers)}
        timer={{ key: "run", ms: GAME_MS }}
      />
      <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />

      <div className={k.wings}>
        <div className={`${k.stage} ${s.stage}`} data-frozen={frozen || undefined} style={{ ["--heat" as string]: Math.min(1, Math.max(0, streak - 1) / 5) }}>
          <span className={s.heat} aria-hidden />
          {last?.ok && <SlabView key={`out${last.n}`} d={last.country.d} box={last.country.box} hue="good" depth={10} className={s.shapeOut} data-side={last.side} aria-hidden />}
          <SlabView key={pos} d={card.country.d} box={card.country.box} hue={frozen ? "bad" : "gold"} depth={11} className={s.shape} role="img" aria-label="Country silhouette" data-testid="shaperush-shape" data-answer={card.country.name} />
          {frozen && last && !last.ok && <AnswerMap key={`m${last.n}`} answer={last.country.name} className={s.answerMap} caption={<>It was <b>{last.name}</b></>} />}
          <Bursts bursts={bursts} />
        </div>

        {card.options.map((o, n) => (
          <button
            key={`${pos}-${n}`}
            type="button"
            className={`${k.option} ${s.opt}`}
            data-side={n}
            data-state={frozen ? (o === card.country ? "answer" : "picked") : "idle"}
            onPointerDown={(e) => {
              e.preventDefault();
              pick(n as 0 | 1);
            }}
            onClick={(e) => e.detail === 0 && pick(n as 0 | 1)}
          >
            <span className={k.keycap}>{n === 0 ? "←" : "→"}</span>
            <span className={s.label}>{labelFor(o)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
