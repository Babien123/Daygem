"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { ComboChip, FloatGain, SprintClock, useSprintClock } from "@/games/kit/observation-fx";
import { sumPoints } from "@/games/kit/scoring";
import { comboLevel, sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { type Call, CHANGE_TEXT, createCards, GAME_MS, PENALTY_MS, scoreCall } from "./logic";
import { PanelArt } from "./Panel";
import s from "./SameSame.module.css";

interface Shown {
  k: number;
  ok: boolean;
  points: number;
}

export function SameSameGame({ seed, onFinish }: GameViewProps) {
  const cards = useMemo(() => createCards(seed), [seed]);
  const [k, setK] = useState(0);
  const [calls, setCalls] = useState<Call[]>([]);
  const [streak, setStreak] = useState(0);
  const [shown, setShown] = useState<Shown | null>(null);
  const [over, setOver] = useState(false);
  const [flash, setFlash] = useState<{ text: string; n: number } | null>(null);
  const callsRef = useRef<Call[]>([]);
  const streakRef = useRef(0);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const busy = useRef(false);
  const card = cards[Math.min(k, cards.length - 1)]!;

  const clock = useSprintClock(GAME_MS, !over, () => {
    sfx.timeUp();
    setOver(true);
  });

  useEffect(() => {
    gameStart.current = performance.now();
    shownAt.current = performance.now();
  }, []);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const all = callsRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [onFinish]);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(finish, 1800);
    return () => window.clearTimeout(id);
  }, [over, finish]);

  // After a call, hold the cards for a beat (longer to show what changed), then deal the next.
  useEffect(() => {
    if (!shown) return;
    const hold = shown.ok ? (cards[shown.k]!.same ? 260 : 520) : 1300;
    const id = window.setTimeout(() => {
      busy.current = false;
      setShown(null);
      if (shown.k + 1 >= cards.length) setOver(true);
      else {
        setK(shown.k + 1);
        shownAt.current = performance.now();
      }
    }, hold);
    return () => window.clearTimeout(id);
  }, [shown, cards]);

  const call = useCallback(
    (saysSame: boolean) => {
      if (over || busy.current) return;
      busy.current = true;
      const ok = saysSame === card.same;
      const c = scoreCall(ok, performance.now() - shownAt.current, streakRef.current);
      callsRef.current = [...callsRef.current, c];
      setCalls(callsRef.current);
      if (ok) {
        streakRef.current += 1;
        sfx.correct(comboLevel(c.mult));
      } else {
        streakRef.current = 0;
        clock.penalize(PENALTY_MS);
        setFlash({ text: `−${PENALTY_MS / 1000}s`, n: callsRef.current.length });
        sfx.wrong();
      }
      setStreak(streakRef.current);
      setShown({ k, ok, points: c.points });
    },
    [over, card, k, clock],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "s") call(true);
      if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") call(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [call]);

  const reveal = shown && card.at && (!shown.ok || !card.same);
  const panel = (side: 0 | 1) => (
    <div className={s.panel} data-side={side}>
      <svg viewBox="0 0 100 100" role="img" aria-label={side === 0 ? "Left pattern" : "Right pattern"}>
        <PanelArt items={side === 0 ? card.left : card.right} />
        {reveal && <circle cx={card.at!.x} cy={card.at!.y} r={card.at!.r} className={s.ring} data-ok={shown.ok || undefined} />}
      </svg>
    </div>
  );

  return (
    <div className={s.game}>
      <GameHud
        round={calls.filter((c) => c.right).length}
        label="Right"
        prompt={
          over ? "Time!" : shown && !shown.ok ? <span className={s.bad}>{card.same ? "They were the same" : CHANGE_TEXT[card.change!]}</span> : streak >= 2 ? <ComboChip streak={streak} mult={Math.min(1.5, 1 + streak * 0.1)} /> : "Same, or different?"
        }
        score={sumPoints(calls)}
        timer={null}
      />
      <SprintClock left={clock.left} total={GAME_MS} flash={flash} />
      <div key={k} className={s.pair} data-testid="samesame-pair" data-same={String(card.same)} data-state={shown ? (shown.ok ? "ok" : "bad") : undefined}>
        {panel(0)}
        {panel(1)}
        {shown?.ok && <FloatGain key={`g${k}`} x={50} y={44} text={`+${shown.points}`} />}
      </div>
      <div className={s.buttons}>
        <button
          type="button"
          className={s.btn}
          data-kind="same"
          onPointerDown={(e) => {
            e.preventDefault();
            call(true);
          }}
          onClick={(e) => e.detail === 0 && call(true)}
        >
          <span className={s.key} aria-hidden>← S</span>
          Same
        </button>
        <button
          type="button"
          className={s.btn}
          data-kind="diff"
          onPointerDown={(e) => {
            e.preventDefault();
            call(false);
          }}
          onClick={(e) => e.detail === 0 && call(false)}
        >
          <span className={s.key} aria-hidden>D →</span>
          Different
        </button>
      </div>
    </div>
  );
}
