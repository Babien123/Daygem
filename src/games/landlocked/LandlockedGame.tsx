"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ATLAS_BY_NAME, fitBox, WORLD } from "@/games/kit/atlas";
import { GameHud } from "@/games/kit/GameHud";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import { WorldMap } from "@/games/kit/WorldMap";
import { comboLevel, sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, continentOf, createDeck, GAME_MS, labelOf, PENALTY_MS, scoreCall } from "./logic";
import s from "./Landlocked.module.css";

const MAP_ASPECT = 1.6;

export function LandlockedGame({ seed, onFinish }: GameViewProps) {
  const deck = useMemo(() => createDeck(seed), [seed]);
  const [pos, setPos] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [frozen, setFrozen] = useState(false);
  const [last, setLast] = useState<{ ok: boolean; n: number; points: number } | null>(null);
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

  const call = useCallback(
    (landlocked: boolean) => {
      if (done.current || frozenRef.current) return;
      const now = performance.now();
      const a = scoreCall(card, landlocked, now - shownAt.current, streakOf(answersRef.current, (x) => x.correct));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setLast({ ok: a.correct, n: answersRef.current.length, points: a.points });
      if (a.correct) {
        sfx.correct(comboLevel(a.multiplier));
        shownAt.current = now;
        setPos((p) => p + 1);
      } else {
        sfx.wrong();
        frozenRef.current = true;
        setFrozen(true);
        // Show the country on the map for a beat, then move on.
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
      if (e.key === "ArrowLeft" || e.key === "1") call(false);
      if (e.key === "ArrowRight" || e.key === "2") call(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [call]);

  const streak = streakOf(answers, (x) => x.correct);
  const right = answers.filter((a) => a.correct).length;
  const view = useMemo(() => {
    const b = ATLAS_BY_NAME.get(card.name)?.box;
    if (!b) return [0, 0, WORLD.width, WORLD.height] as [number, number, number, number];
    return fitBox([[b[0], b[1]], [b[2], b[3]]], MAP_ASPECT, 0.9, 40);
  }, [card]);

  return (
    <div className={s.game}>
      <GameHud
        round={right}
        label="Right"
        prompt={
          frozen ? (
            <span className={s.bad}>{labelOf(card.name)} {card.landlocked ? "is landlocked" : "has a coast"}</span>
          ) : streak >= 2 ? (
            <span className={s.combo} key={streak}>
              {streak} in a row · × {comboMultiplier(streak).toFixed(1)}
            </span>
          ) : (
            "Coast or landlocked?"
          )
        }
        score={sumPoints(answers)}
        timer={{ key: "run", ms: GAME_MS }}
      />

      <div className={s.stage} data-frozen={frozen || undefined}>
        {frozen ? (
          <div className={s.map} key={`m${pos}`}>
            <WorldMap viewBox={view} hit={card.name} />
          </div>
        ) : (
          <div className={s.card} key={pos} data-testid="landlocked-card" data-answer={card.landlocked ? "landlocked" : "coast"}>
            <span className="eyebrow">{continentOf(card.name)}</span>
            <b className={s.name}>{labelOf(card.name)}</b>
          </div>
        )}
        {last && (
          <span className={s.gain} key={`g${last.n}`} data-ok={last.ok || undefined}>
            {last.ok ? `+${last.points}` : "combo lost"}
          </span>
        )}
      </div>

      <div className={s.options}>
        {[false, true].map((ll) => (
          <button
            key={String(ll)}
            type="button"
            className={s.opt}
            data-kind={ll ? "land" : "coast"}
            data-state={frozen ? (ll === card.landlocked ? "answer" : "picked") : "idle"}
            onPointerDown={(e) => {
              e.preventDefault();
              call(ll);
            }}
            onClick={(e) => e.detail === 0 && call(ll)}
          >
            <span className={s.key}>{ll ? "→" : "←"}</span>
            <Icon land={ll} />
            {ll ? "Landlocked" : "Coast"}
          </button>
        ))}
      </div>
    </div>
  );
}

function Icon({ land }: { land: boolean }) {
  return land ? (
    <svg viewBox="0 0 24 24" className={s.icon} aria-hidden>
      <path d="M3 18 9 8l4 6 3-4 5 8z" fill="currentColor" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className={s.icon} aria-hidden>
      <path d="M2 10c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 16c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
