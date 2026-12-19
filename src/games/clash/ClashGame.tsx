"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { ComboMeter, Spark } from "@/games/kit/Juice";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type ColorId, COLORS, createCards, scoreTap, type Tap, TIME_MS } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Clash.module.css";

const ink = (id: ColorId) => COLORS.find((c) => c.id === id)!;
const KEYS: Record<string, number> = { "1": 0, "2": 1, "3": 2, "4": 3, ArrowLeft: 0, ArrowUp: 1, ArrowDown: 2, ArrowRight: 3 };

export function ClashGame({ seed, onFinish }: GameViewProps) {
  const cards = useMemo(() => createCards(seed), [seed]);
  const [i, setI] = useState(0);
  const [taps, setTaps] = useState<Tap[]>([]);
  const [left, setLeft] = useState(TIME_MS);
  const [over, setOver] = useState(false);
  const [flash, setFlash] = useState<{ ok: boolean; n: number; pts: number } | null>(null);
  const tapsRef = useRef<Tap[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const card = cards[Math.min(i, cards.length - 1)]!;

  useEffect(() => {
    gameStart.current = performance.now();
    shownAt.current = performance.now();
    const end = performance.now() + TIME_MS;
    let raf = 0;
    const tick = () => {
      const t = end - performance.now();
      setLeft(Math.max(0, t));
      if (t <= 0) return setOver(true);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!over) return;
    sfx.timeUp();
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const all = tapsRef.current;
      onFinish({ perfect: all.every((a) => a.correct) && all.length >= 10,
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }, 1800);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const pick = useCallback(
    (id: ColorId) => {
      if (over) return;
      const streak = streakOf(tapsRef.current, (t) => t.correct);
      const t = scoreTap(card, id, performance.now() - shownAt.current, streak);
      tapsRef.current = [...tapsRef.current, t];
      setTaps(tapsRef.current);
      setFlash({ ok: t.correct, n: tapsRef.current.length, pts: t.points });
      if (t.correct) sfx.hit(streak);
      else sfx.wrong();
      shownAt.current = performance.now();
      setI((n) => n + 1);
    },
    [card, over],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = KEYS[e.key];
      if (k === undefined) return;
      e.preventDefault();
      pick(card.order[k]!);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pick, card]);

  const streak = streakOf(taps, (t) => t.correct);
  const right = taps.filter((t) => t.correct).length;
  const secs = Math.ceil(left / 1000);

  return (
    <div className={s.game}>
      <GameHud round={right} label="Correct" prompt={over ? "Time!" : "Tap the INK colour"} score={sumPoints(taps)} timer={null} />
      <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
      <div className={s.clock} data-low={secs <= 5 || undefined}>
        <span className={s.bar} style={{ transform: `scaleX(${left / TIME_MS})` }} />
        <span className={`${s.secs} num`}>{secs}s</span>
      </div>
      <div className={s.stage} data-flash={flash ? (flash.ok ? "ok" : "bad") : undefined} key={`f${flash?.n ?? 0}`}>
        {flash?.ok && <Spark tone={streak >= 5 ? "great" : "good"} sparks={10} spread={80} />}
        {!over ? (
          <span className={s.word} key={i} style={{ color: ink(card.ink).ink }} data-testid="clash-word" data-ink={card.ink}>
            {ink(card.word).label}
          </span>
        ) : (
          <span className={s.done}>
            {right} right · {taps.length - right} wrong
          </span>
        )}
        {flash && !over && <span className={s.pts} data-ok={flash.ok}>{flash.ok ? `+${flash.pts}` : "✕"}</span>}
      </div>
      <div className={s.buttons} data-shuffled={i >= 15 || undefined}>
        {card.order.map((id, k) => (
          <button
            key={`${i}-${id}`}
            type="button"
            className={s.btn}
            style={{ ["--c" as string]: ink(id).ink }}
            onPointerDown={(e) => {
              e.preventDefault();
              pick(id);
            }}
            aria-label={id}
            disabled={over}
          >
            <span className={s.swatch} />
            <span className={s.key}>{k + 1}</span>
          </button>
        ))}
      </div>
      <p className={s.hint}>{i >= 15 ? "The buttons shuffle now. Read the colour, not the word." : "Ignore what the word says. Tap the colour it's printed in. Keys 1–4 work too."}</p>
    </div>
  );
}
