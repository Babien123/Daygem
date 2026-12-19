"use client";

import { type CSSProperties, type PointerEvent as RPointerEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { Glyph, GLYPH_HEX } from "@/games/kit/memory-glyphs";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, CARDS, createStream, LIVES, scoreAnswer } from "./logic";
import s from "./SeenIt.module.css";

type Phase = "ready" | "show" | "result" | "over";
const READY_MS = 1000;
const RIGHT_MS = 380;
const WRONG_MS = 1500;
const OVER_MS = 1400;
const SWIPE_PX = 64;

export function SeenItGame({ seed, onFinish }: GameViewProps) {
  const cards = useMemo(() => createStream(seed), [seed]);
  const [i, setI] = useState(0);
  const card = cards[i]!;
  const [phase, setPhase] = useState<Phase>("ready");
  const phaseRef = useRef<Phase>("ready");
  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const [said, setSaid] = useState<boolean | null>(null);
  const [drag, setDrag] = useState(0);
  const dragFrom = useRef<number | null>(null);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    gameStart.current = performance.now();
  }, []);

  const lives = LIVES - answers.filter((a) => !a.right).length;

  const answer = useCallback(
    (seen: boolean | null) => {
      if (phaseRef.current !== "show") return;
      const a = scoreAnswer(card, seen, performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.right));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setSaid(seen);
      setDrag(0);
      dragFrom.current = null;
      if (a.right) sfx.whoosh();
      go("result");
    },
    [card],
  );
  const answerRef = useRef(answer);
  answerRef.current = answer;

  useEffect(() => {
    let ms = 0;
    let next: () => void = () => {};
    if (phase === "ready") {
      ms = READY_MS;
      next = () => {
        shownAt.current = performance.now();
        go("show");
      };
    } else if (phase === "show") {
      ms = card.ms;
      next = () => {
        sfx.timeUp();
        answerRef.current(null);
      };
    } else if (phase === "result") {
      const last = answersRef.current[answersRef.current.length - 1];
      ms = last?.right ? RIGHT_MS : WRONG_MS;
      next = () => {
        const left = LIVES - answersRef.current.filter((a) => !a.right).length;
        if (left <= 0 || i + 1 >= cards.length) return go("over");
        setSaid(null);
        setI(i + 1);
        shownAt.current = performance.now();
        go("show");
      };
    } else if (phase === "over") {
      ms = OVER_MS;
      next = () => {
        if (finished.current) return;
        finished.current = true;
        const all = answersRef.current;
        onFinish({
          score: sumPoints(all),
          rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
          durationMs: Math.round(performance.now() - gameStart.current),
        });
      };
    } else return;
    const id = window.setTimeout(next, ms);
    return () => window.clearTimeout(id);
  }, [phase, i, card.ms, cards.length, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === "arrowleft" || k === "n") answerRef.current(false);
      else if (k === "arrowright" || k === "s" || k === "y") answerRef.current(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (phaseRef.current !== "show") return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragFrom.current = e.clientX;
  };
  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    if (dragFrom.current === null || phaseRef.current !== "show") return;
    setDrag(e.clientX - dragFrom.current);
  };
  const onUp = () => {
    if (dragFrom.current === null) return;
    dragFrom.current = null;
    if (drag > SWIPE_PX) answer(true);
    else if (drag < -SWIPE_PX) answer(false);
    else setDrag(0);
  };

  const score = sumPoints(answers);
  const last = answers[answers.length - 1];
  const hex = GLYPH_HEX[card.colour];
  const fly = phase === "result" && last?.right ? (said ? "right" : "left") : undefined;
  const lean = drag > 24 ? "seen" : drag < -24 ? "new" : undefined;

  let prompt = "Seen it, or new?";
  if (phase === "ready") prompt = "Get ready";
  else if (phase === "over") prompt = lives <= 0 ? "Out of lives" : "Deck cleared!";

  return (
    <div className={s.game} data-testid="seenit" data-phase={phase} data-seen={card.seen} data-index={i}>
      <GameHud round={i + 1} rounds={CARDS} label="Card" prompt={prompt} score={score} timer={phase === "show" ? { key: `c${i}`, ms: card.ms, tone: "accent" } : null} />
      <div className={s.lives} aria-label={`${lives} of ${LIVES} lives left`}>
        {Array.from({ length: LIVES }, (_, k) => (
          <span key={k} data-on={k < lives || undefined} />
        ))}
      </div>

      <div className={s.stage} data-lean={lean} data-phase={phase} data-result={phase === "result" ? (last?.right ? "right" : "wrong") : undefined}>
        <span className={s.side} data-side="new" aria-hidden>
          New
        </span>
        <span className={s.side} data-side="seen" aria-hidden>
          Seen it
        </span>
        <div className={s.deck} aria-hidden>
          <span />
          <span />
        </div>
        {phase === "ready" ? (
          <div className={s.readyCard} key="ready">
            <span className={s.eyebrow}>{CARDS} cards</span>
            <span className={s.big}>Ready?</span>
            <span className={s.sub}>The first one is always new</span>
          </div>
        ) : (
          <div
            key={`c${i}`}
            className={s.card}
            data-fly={fly}
            data-wrong={phase === "result" && !last?.right ? true : undefined}
            style={{ "--c": hex, "--cglow": `${hex}66`, "--ctint": `${hex}26`, "--dx": `${drag}px`, "--rot": `${drag / 14}deg` } as CSSProperties}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            data-dragging={drag !== 0 || undefined}
          >
            <Glyph shape={card.shape} colour={hex} className={s.glyph} />
            {phase === "result" && last?.right && card.seen && (
              <span className={s.chip} data-tone="good">
                {card.lag} back
              </span>
            )}
            {phase === "result" && !last?.right && (
              <span className={s.chip} data-tone="bad">
                {last?.timedOut ? "Too slow: " : ""}
                {card.seen ? `seen ${card.lag} card${card.lag === 1 ? "" : "s"} ago` : "it was new"}
              </span>
            )}
          </div>
        )}
      </div>

      <div className={s.footer} aria-live="polite">
        {phase === "result" && last?.right ? (
          <PointsLine points={last.points} parts={[`100`, `${last.speed} speed`, ...(last.reach ? [`${last.reach} reach`] : [])]} multiplier={last.multiplier} />
        ) : phase === "result" && last ? (
          <span className={s.bad}>
            <MissSound />
            {lives > 0 ? `${lives} ${lives === 1 ? "life" : "lives"} left` : "No lives left"}
          </span>
        ) : phase === "over" ? (
          <span className={s.hint}>
            {answers.filter((a) => a.right).length} of {answers.length} right
          </span>
        ) : (
          <span className={s.hint}>Swipe the card, or tap below</span>
        )}
      </div>

      <div className={s.buttons}>
        <button
          type="button"
          className={s.btn}
          data-kind="new"
          data-testid="seenit-new"
          disabled={phase !== "show"}
          data-picked={(phase === "result" && said === false) || undefined}
          onPointerDown={(e) => {
            e.preventDefault();
            answer(false);
          }}
          onClick={(e) => {
            if (e.detail === 0) answer(false);
          }}
        >
          <span className={s.btnIcon} aria-hidden>
            ✦
          </span>
          New
          <kbd className={s.kbd}>←</kbd>
        </button>
        <button
          type="button"
          className={s.btn}
          data-kind="seen"
          data-testid="seenit-seen"
          disabled={phase !== "show"}
          data-picked={(phase === "result" && said === true) || undefined}
          onPointerDown={(e) => {
            e.preventDefault();
            answer(true);
          }}
          onClick={(e) => {
            if (e.detail === 0) answer(true);
          }}
        >
          <span className={s.btnIcon} aria-hidden>
            ↺
          </span>
          Seen it
          <kbd className={s.kbd}>→</kbd>
        </button>
      </div>
    </div>
  );
}
