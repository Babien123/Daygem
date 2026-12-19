"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { ComboMeter, Spark } from "@/games/kit/Juice";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Card, centred, createCards, type Pick, scorePick, TIME_MS } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Turn.module.css";

export function TurnGame({ seed, onFinish }: GameViewProps) {
  const cards = useMemo(() => createCards(seed), [seed]);
  const [i, setI] = useState(0);
  const [picks, setPicks] = useState<Pick[]>([]);
  const [left, setLeft] = useState(TIME_MS);
  const [over, setOver] = useState(false);
  const [flash, setFlash] = useState<{ ok: boolean; n: number; pts: number; was: boolean } | null>(null);
  const picksRef = useRef<Pick[]>([]);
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
      if (t <= 0) {
        sfx.timeUp();
        return setOver(true);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const all = picksRef.current;
      onFinish({ perfect: all.every((a) => a.correct) && all.length >= 10,
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }, 1800);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const answer = useCallback(
    (mirror: boolean) => {
      if (over) return;
      const p = scorePick(card, mirror, performance.now() - shownAt.current, streakOf(picksRef.current, (x) => x.correct));
      picksRef.current = [...picksRef.current, p];
      setPicks(picksRef.current);
      setFlash({ ok: p.correct, n: picksRef.current.length, pts: p.points, was: card.mirrored });
      if (p.correct) sfx.hit(streakOf(picksRef.current, (x) => x.correct));
      else sfx.wrong();
      shownAt.current = performance.now();
      if (i + 1 >= cards.length) setOver(true);
      else setI(i + 1);
    },
    [card, over, i, cards.length],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "s") answer(false);
      if (e.key === "ArrowRight" || e.key.toLowerCase() === "m") answer(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answer]);

  const streak = streakOf(picks, (p) => p.correct);
  const right = picks.filter((p) => p.correct).length;
  const secs = Math.ceil(left / 1000);

  return (
    <div className={s.game}>
      <GameHud round={right} label="Correct" prompt={over ? "Time!" : "Same shape turned, or a mirror image?"} score={sumPoints(picks)} timer={null} />
      <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
      <div className={s.clock} data-low={secs <= 8 || undefined}>
        <span className={s.bar} style={{ transform: `scaleX(${left / TIME_MS})` }} />
        <span className={`${s.secs} num`}>{secs}s</span>
      </div>
      <div className={s.stage} key={`f${flash?.n ?? 0}`} data-flash={flash ? (flash.ok ? "ok" : "bad") : undefined} data-testid="turn-stage" data-answer={card.mirrored ? "mirror" : "same"}>
        {flash?.ok && <Spark tone={streak >= 5 ? "great" : "good"} sparks={10} spread={80} />}
        <Shape card={card} side="a" key={`a${i}`} />
        <span className={s.vs} aria-hidden>
          ↻
        </span>
        <Shape card={card} side="b" key={`b${i}`} />
        {flash && <span className={s.toast} data-ok={flash.ok}>{flash.ok ? `+${flash.pts}` : `✕ it was ${flash.was ? "a mirror" : "the same"}`}</span>}
      </div>
      <div className={s.buttons}>
        <button type="button" className={s.btn} onPointerDown={(e) => (e.preventDefault(), answer(false))} disabled={over}>
          <span className={s.icon}>↻</span> Same
          <span className={s.key}>←</span>
        </button>
        <button type="button" className={s.btn} data-kind="mirror" onPointerDown={(e) => (e.preventDefault(), answer(true))} disabled={over}>
          <span className={s.icon}>⇋</span> Mirror
          <span className={s.key}>→</span>
        </button>
      </div>
      <p className={s.hint}>{over ? `${right} right · ${picks.length - right} wrong` : "The right shape is always turned. Is it the same piece, or flipped over? Keys ← and → work too."}</p>
    </div>
  );
}

function Shape({ card, side }: { card: Card; side: "a" | "b" }) {
  const cells = centred(card.cells, side === "b" && card.mirrored);
  const angle = side === "a" ? card.baseAngle : card.angle;
  // Fit the piece's rotation circle, so it is as big as it can be at any angle.
  const r = Math.max(...cells.flatMap(([x, y]) => [Math.hypot(x, y), Math.hypot(x + 1, y), Math.hypot(x, y + 1), Math.hypot(x + 1, y + 1)])) + 0.25;
  return (
    <div className={s.panel} data-side={side}>
      <svg viewBox={`${-r} ${-r} ${2 * r} ${2 * r}`} className={s.svg} aria-label={side === "a" ? "Reference shape" : "Turned shape"} role="img">
        <g transform={`rotate(${angle})`}>
          <g className={s.piece}>
            {cells.map(([x, y], k) => (
              <rect key={k} x={x + 0.04} y={y + 0.04} width={0.92} height={0.92} rx={0.14} />
            ))}
          </g>
        </g>
      </svg>
    </div>
  );
}
