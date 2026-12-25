"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Flag, preloadFlags } from "@/games/flags/Flag";
import type { FlagCountry } from "@/games/flags/data";
import { themeLabel } from "@/games/flags/themes";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { comboLevel, sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createDeck, GAME_MS, PENALTY_MS, scorePick } from "./logic";
import s from "./FlagRush.module.css";

export function FlagRushGame({ seed, theme, onFinish }: GameViewProps) {
  const deck = useMemo(() => createDeck(seed, theme), [seed, theme]);
  const [pos, setPos] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [frozen, setFrozen] = useState(false);
  const [last, setLast] = useState<{ side: 0 | 1; ok: boolean; n: number; country: FlagCountry } | null>(null);
  const [bursts, burst] = useBursts();
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const done = useRef(false);
  const frozenRef = useRef(false);
  const card = deck[pos % deck.length]!;

  // Keep the next few flags downloading ahead of the player.
  useEffect(() => preloadFlags(deck.slice(pos, pos + 4).map((c) => c.country.c)), [deck, pos]);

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
      setLast({ side, ok: a.correct, n: answersRef.current.length, country: card.country });
      if (a.correct) {
        burst({ x: side === 0 ? 30 : 70, y: 38, tone: a.multiplier >= 1.5 ? "great" : "good", label: `+${a.points}`, sparks: 12, spread: 70 });
        sfx.correct(comboLevel(a.multiplier));
        shownAt.current = now;
        setPos((p) => p + 1);
      } else {
        sfx.wrong();
        if (streakOf(answersRef.current.slice(0, -1), (x) => x.correct) >= 2) burst({ x: 50, y: 30, tone: "bad", label: "Combo lost", sparks: 0 });
        frozenRef.current = true;
        setFrozen(true);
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
    <div className={s.game}>
      <GameHud
        round={right}
        label="Named"
        prompt={frozen && last ? <span className={s.bad}>It&apos;s {last.country.name}</span> : "Whose flag?"}
        score={sumPoints(answers)}
        timer={{ key: "run", ms: GAME_MS }}
      />
      <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />

      <div className={`${k.stage} ${s.stage}`} data-frozen={frozen || undefined} style={{ ["--heat" as string]: Math.min(1, Math.max(0, streak - 1) / 5) }}>
        <span className={s.theme}>{themeLabel(theme)}</span>
        {last?.ok && (
          <div key={`out${last.n}`} className={s.flagOut} data-side={last.side} aria-hidden>
            <Flag code={last.country.c} label="" />
          </div>
        )}
        <div key={pos} className={s.flagBox} data-testid="flagrush-card" data-answer={card.country.c}>
          <Flag code={card.country.c} label="Mystery flag" />
        </div>
        <Bursts bursts={bursts} />
      </div>

      <div className={s.options}>
        {card.options.map((o, n) => {
          const state = frozen ? (o.c === card.country.c ? "answer" : "picked") : "idle";
          return (
            <button
              key={`${pos}-${n}`}
              type="button"
              className={`${k.option} ${s.opt}`}
              data-state={state}
              data-code={o.c}
              onPointerDown={(e) => {
                e.preventDefault();
                pick(n as 0 | 1);
              }}
              onClick={(e) => e.detail === 0 && pick(n as 0 | 1)}
            >
              <span className={k.keycap}>{n === 0 ? "←" : "→"}</span>
              <span className={s.optLabel}>{o.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
