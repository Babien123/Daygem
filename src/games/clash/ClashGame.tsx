"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import a from "@/games/kit/ArcadeField.module.css";
import { GameHud } from "@/games/kit/GameHud";
import { ComboChip, FloatText, Sparks } from "@/games/kit/ReactionFx";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Card, type ColorId, COLORS, createCards, scoreTap, type Tap, TIME_MS } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Clash.module.css";
import { Workshop } from "./Workshop";

const ink = (id: ColorId) => COLORS.find((c) => c.id === id)!;
/** The same ink deep down: the outline that keeps a yellow word readable on white, and the thick edge of its button. */
const DEEP: Record<ColorId, string> = { red: "#9d1226", blue: "#153a9e", green: "#0a6b43", yellow: "#a4600a" };
/** Every card lies a little differently in the pile. */
const TILT = [-3.4, 2.2, -1.4, 3, -2.4];
/** The buttons start to move from this card on (see logic.ts). */
const SHUFFLE_FROM = 15;
const KEYS: Record<string, number> = { "1": 0, "2": 1, "3": 2, "4": 3, ArrowLeft: 0, ArrowUp: 1, ArrowDown: 2, ArrowRight: 3 };

/** A white card with the word in its ink. SVG letters: browsers that force dark pages leave them alone, so the ink stays the ink. */
function Word({ card }: { card: Card }) {
  const size = ink(card.word).label.length > 5 ? 86 : 104;
  return (
    <svg viewBox="0 0 400 150" className={s.word} fontSize={size} aria-hidden>
      <text x="200" y="110" textAnchor="middle" fill={DEEP[card.ink]} stroke={DEEP[card.ink]} strokeWidth="11" strokeLinejoin="round" transform="translate(0 6)">
        {ink(card.word).label}
      </text>
      <text x="200" y="110" textAnchor="middle" fill={ink(card.ink).ink} stroke={DEEP[card.ink]} strokeWidth="7" strokeLinejoin="round" paintOrder="stroke">
        {ink(card.word).label}
      </text>
    </svg>
  );
}

export function ClashGame({ seed, onFinish }: GameViewProps) {
  const cards = useMemo(() => createCards(seed), [seed]);
  const [i, setI] = useState(0);
  const [taps, setTaps] = useState<Tap[]>([]);
  const [over, setOver] = useState(false);
  const [flash, setFlash] = useState<{ ok: boolean; n: number; pts: number; slot: number } | null>(null);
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
      if (performance.now() >= end) return setOver(true);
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
      onFinish({ perfect: all.every((t) => t.correct) && all.length >= 10,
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
      setFlash({ ok: t.correct, n: tapsRef.current.length, pts: t.points, slot: card.order.indexOf(id) });
      if (t.correct) sfx.hit(streak);
      else sfx.wrong();
      shownAt.current = performance.now();
      setI((n) => n + 1);
    },
    [card, over],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = KEYS[e.key];
      if (n === undefined) return;
      e.preventDefault();
      pick(card.order[n]!);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pick, card]);

  const streak = streakOf(taps, (t) => t.correct);
  const right = taps.filter((t) => t.correct).length;
  const gone = flash ? cards[i - 1] : undefined;
  const shuffled = i >= SHUFFLE_FROM;

  return (
    <div className={s.game}>
      <GameHud
        round={right}
        label="Correct"
        prompt={
          over ? (
            "Time!"
          ) : streak > 1 && i !== SHUFFLE_FROM ? (
            <ComboChip streak={streak} multiplier={comboMultiplier(streak)} />
          ) : i === SHUFFLE_FROM ? (
            "The buttons move now!"
          ) : (
            <>
              Tap the <b className={s.ink}>INK</b> colour
            </>
          )
        }
        score={sumPoints(taps)}
        timer={over ? null : { key: "clash", ms: TIME_MS, tone: "accent" }}
      />
      <div className={`${k.stage} ${s.stage}`}>
        <span className={s.lamps} aria-hidden />
        <Workshop />
        {!over && (
          <>
            <span className={`${s.card} ${s.pile}`} style={{ "--tilt": "6deg" } as CSSProperties} aria-hidden />
            <span className={`${s.card} ${s.pile}`} style={{ "--tilt": "-5deg" } as CSSProperties} aria-hidden />
            {/* The answered card leaves from under the new one, so the next word can be read at once. */}
            {gone && flash && (
              <span className={`${s.card} ${s.gone}`} key={`g${flash.n}`} data-ok={flash.ok} style={{ "--tilt": `${TILT[(i - 1) % TILT.length]}deg`, "--slot": flash.slot - 1.5 } as CSSProperties} aria-hidden>
                <Word card={gone} />
              </span>
            )}
            <span className={s.card} key={i} style={{ "--tilt": `${TILT[i % TILT.length]}deg` } as CSSProperties} data-testid="clash-word" data-ink={card.ink} role="img" aria-label={`The word ${ink(card.word).label}, printed in ${card.ink}`}>
              <Word card={card} />
            </span>
          </>
        )}
        {flash && !over && (
          <div className={s.fx} key={`f${flash.n}`} aria-hidden>
            {!flash.ok && <span className={s.flash} />}
            <FloatText x={50} y={26} text={flash.ok ? `+${flash.pts}` : `it was ${gone?.ink}`} tone={flash.ok ? "gold" : "bad"} />
          </div>
        )}
        {over && (
          <div className={a.banner}>
            <b>{right} right</b>
            <small>{taps.length - right} wrong</small>
          </div>
        )}
      </div>
      <div className={s.buttons} data-shuffled={shuffled || undefined}>
        {card.order.map((id, n) => (
          <button
            key={shuffled ? `${i}-${id}` : id}
            type="button"
            className={s.btn}
            style={{ "--c": ink(id).ink, "--deep": DEEP[id] } as CSSProperties}
            onPointerDown={(e) => {
              e.preventDefault();
              pick(id);
            }}
            aria-label={id}
            disabled={over}
          >
            <span className={`${k.keycap} ${s.key}`}>{n + 1}</span>
          </button>
        ))}
        {/* The button you hit throws the sparks: over the card they would lie on the next word, in the last one's colour. */}
        {flash?.ok && !over && <Sparks key={`s${flash.n}`} x={(flash.slot + 0.5) * 25} y={30} color={gone ? ink(gone.ink).ink : "#ffcb3d"} count={streak >= 5 ? 18 : 12} spread={streak >= 5 ? 130 : 96} />}
      </div>
      <p className={`${k.hint} ${s.hint}`}>
        {shuffled ? "The buttons shuffle now. Read the colour, not the word." : "Ignore what the word says. Tap the colour it's printed in."}
        <span className={k.keys}> Keys 1–4 work too.</span>
      </p>
    </div>
  );
}
