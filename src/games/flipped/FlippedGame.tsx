"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import m from "@/games/kit/MapBoard.module.css";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import { SlabView } from "@/games/kit/Slab";
import k from "@/games/kit/Stage.module.css";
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
  const [bursts, burst] = useBursts();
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
      if (a.correct) {
        sfx.correct(comboLevel(a.multiplier));
        burst({ x: 50, y: 52, tone: a.multiplier >= 1.3 ? "great" : "good", sparks: 14, spread: 110 });
      } else sfx.wrong();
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
    [card, index, finish, burst],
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
  // On reveal the shape turns back to its true orientation: unmirrored, north up.
  const lies = revealed ? "rotate(0deg) scaleX(1)" : `rotate(${card.rotate}deg) scaleX(${card.mirrored ? -1 : 1})`;
  const streak = streakOf(answers, (x) => x.correct);

  return (
    <div className={m.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          !a ? (
            streak >= 2 ? <>{streak} in a row · <b className={s.combo}>×{comboMultiplier(streak).toFixed(1)}</b></> : <><b className={s.real}>Real</b> or <b className={s.flip}>mirrored</b>?</>
          ) : a.correct ? (
            <PointsLine silent points={a.points} parts={[`it was ${card.mirrored ? "mirrored" : "the real shape"}`]} multiplier={a.multiplier} />
          ) : (
            <Miss silent>{a.said === null ? "Time's up" : "Wrong call"} · it was {card.mirrored ? "mirrored" : "the real shape"}</Miss>
          )
        }
        score={sumPoints(answers)}
        timer={revealed ? null : { key: `t${index}`, ms: ROUND_MS }}
      />

      <div className={k.wings}>
        <div className={`${k.stage} ${s.stage}`} data-state={a ? (a.correct ? "right" : "wrong") : "ask"}>
          <span className={s.beam} aria-hidden />
          <SlabView
            key={index}
            d={card.country.d}
            box={card.country.box}
            hue={!a ? "gold" : card.mirrored ? "pink" : "teal"}
            depth={11}
            square
            turn={lies}
            className={s.shape}
            role="img"
            aria-label={`Silhouette of ${labelFor(card.country)}`}
            data-testid="flipped-shape"
            data-mirrored={card.mirrored}
          />
          <span className={s.name} key={`n${index}`}>
            {labelFor(card.country)}
          </span>
          {card.rotate !== 0 && !revealed && <span className={`${k.chip} ${s.turned}`}>turned {Math.abs(card.rotate)}°</span>}
          <Bursts bursts={bursts} />
        </div>

        {[false, true].map((flip) => (
          <button
            key={String(flip)}
            type="button"
            className={`${k.option} ${s.opt}`}
            data-kind={flip ? "flip" : "real"}
            data-state={a ? (flip === card.mirrored ? "answer" : a.said === flip ? "picked" : "dim") : "idle"}
            onPointerDown={(e) => {
              e.preventDefault();
              call(flip);
            }}
            onClick={(e) => e.detail === 0 && call(flip)}
          >
            <span className={k.keycap}>{flip ? "→" : "←"}</span>
            <span className={s.icon} aria-hidden>
              R
            </span>
            {flip ? "Mirrored" : "Real"}
          </button>
        ))}
      </div>
    </div>
  );
}
