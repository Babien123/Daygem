"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { paint } from "@/components/play/palette";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import { SprintClock } from "@/games/kit/numbersKit";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Card, centred, createCards, type Pick, scorePick, TIME_MS } from "./logic";
import s from "./Turn.module.css";

export function TurnGame({ seed, onFinish }: GameViewProps) {
  const cards = useMemo(() => createCards(seed), [seed]);
  const [i, setI] = useState(0);
  const [picks, setPicks] = useState<Pick[]>([]);
  const [left, setLeft] = useState(TIME_MS);
  const [over, setOver] = useState(false);
  const [flash, setFlash] = useState<{ ok: boolean; n: number; pts: number; card: Card } | null>(null);
  const [bursts, burst] = useBursts();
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
      setFlash({ ok: p.correct, n: picksRef.current.length, pts: p.points, card });
      if (p.correct) {
        const streak = streakOf(picksRef.current, (x) => x.correct);
        sfx.hit(streak);
        burst({ x: 50, y: 50, tone: streak >= 5 ? "great" : "good", sparks: 12 });
      }
      else sfx.wrong();
      shownAt.current = performance.now();
      if (i + 1 >= cards.length) setOver(true);
      else setI(i + 1);
    },
    [card, over, i, cards.length, burst],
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

  return (
    <div className={s.game}>
      <GameHud round={right} label="Correct" prompt={over ? "Time!" : "Same shape turned, or a mirror image?"} score={sumPoints(picks)} />
      <SprintClock left={left} total={TIME_MS} />
      <div className={k.duo}>
        <div className={`${k.stage} ${s.stage}`} data-testid="turn-stage" data-answer={card.mirrored ? "mirror" : "same"} data-over={over || undefined}>
          {flash && <span key={`f${flash.n}`} className={s.flash} data-ok={flash.ok} aria-hidden />}
          <span className={s.disc} data-side="a">
            <Dial />
            <Piece card={card} side="a" key={`a${i}`} />
          </span>
          <span className={s.disc} data-side="b">
            <Dial />
            <Piece card={card} side="b" key={`b${i}`} />
          </span>
          <TurnMark className={s.turned} />
          <MirrorMark className={s.mirrored} />
          {/* The pair you just called: together when you were right, down when you weren't. */}
          {flash && (
            <span key={`l${flash.n}`} className={s.gone} data-ok={flash.ok} aria-hidden>
              <span className={s.disc} data-side="a">
                <Piece card={flash.card} side="a" still />
              </span>
              <span className={s.disc} data-side="b">
                <Piece card={flash.card} side="b" still />
              </span>
            </span>
          )}
          {flash && !over && (
            <span key={`t${flash.n}`} className={s.toast} data-ok={flash.ok}>
              {flash.ok ? `+${flash.pts}` : `✕ it was ${flash.card.mirrored ? "a mirror" : "the same"}`}
            </span>
          )}
          {over && (
            <div className={s.total}>
              <span>
                <b>{right}</b> right
              </span>
              <span data-bad>
                <b>{picks.length - right}</b> wrong
              </span>
            </div>
          )}
          <Bursts bursts={bursts} />
        </div>
        <div className={s.side}>
          <div className={s.buttons}>
            <button type="button" className={s.btn} style={paint("teal")} onPointerDown={(e) => (e.preventDefault(), answer(false))} disabled={over}>
              <TurnMark className={s.icon} />
              Same
              <span className={`${k.keycap} ${s.key}`}>←</span>
            </button>
            <button type="button" className={s.btn} style={paint("pink")} onPointerDown={(e) => (e.preventDefault(), answer(true))} disabled={over}>
              <MirrorMark className={s.icon} />
              Mirror
              <span className={`${k.keycap} ${s.key}`}>→</span>
            </button>
          </div>
          <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
          <p className={`${k.hint} ${s.tip}`}>The orange shape is always turned. Is it the same piece, or flipped over?</p>
        </div>
      </div>
    </div>
  );
}

/** Round and round: the same piece, turned. */
function TurnMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <path d="M9 30A16 16 0 1 1 33 37" className={s.stroke} />
      <path d="M43 36L29 46L27 29Z" className={s.fill} />
    </svg>
  );
}

/** Left and right of a line: the piece in a mirror. */
function MirrorMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <path d="M24 5V43" className={s.dash} />
      <path d="M18 13V36H3Z" className={s.fill} />
      <path d="M30 13V36H45Z" className={s.outline} />
    </svg>
  );
}

/** The plate a piece lies on, marked all round like a dial: it is there to be turned. */
function Dial() {
  return (
    <svg viewBox="-50 -50 100 100" className={s.dial} aria-hidden>
      <circle r="49" className={s.rim} />
      <circle r="45" className={s.plate} />
      <circle r="41.5" className={s.ticks} pathLength={360} />
      <circle r="41.5" className={s.marks} pathLength={360} />
    </svg>
  );
}

function Piece({ card, side, still }: { card: Card; side: "a" | "b"; still?: boolean }) {
  const cells = centred(card.cells, side === "b" && card.mirrored);
  const angle = side === "a" ? card.baseAngle : card.angle;
  // Fit the piece's rotation circle, so it is as big as it can be at any angle.
  const r = Math.max(...cells.flatMap(([x, y]) => [Math.hypot(x, y), Math.hypot(x + 1, y), Math.hypot(x, y + 1), Math.hypot(x + 1, y + 1)])) * 1.27;
  // Light and thickness stay put on the screen while the piece turns: they must not give the turn away.
  const layer = (name: string | undefined, grow: number, rx: number, dy = 0, dx = 0) => (
    <g transform={`translate(${dx} ${dy}) rotate(${angle})`} className={name}>
      {cells.map(([x, y], n) => (
        <rect key={n} x={x - grow} y={y - grow} width={1 + 2 * grow} height={1 + 2 * grow} rx={rx} />
      ))}
    </g>
  );
  return (
    <svg viewBox={`${-r} ${-r} ${2 * r} ${2 * r}`} className={s.svg} data-side={side} data-still={still || undefined} aria-label={still ? undefined : side === "a" ? "Reference shape" : "Turned shape"} role={still ? undefined : "img"}>
      {layer(s.shadow, 0.02, 0.24, 0.42, 0.06)}
      {layer(s.lip, 0.025, 0.24, 0.2)}
      {layer(s.lip, 0.025, 0.24, 0.1)}
      {layer(s.top, -0.02, 0.24)}
      {layer(s.shine, -0.17, 0.17)}
    </svg>
  );
}
