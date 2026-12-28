"use client";

import { type CSSProperties, type PointerEvent as RPointerEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import beside from "@/games/headcount/beside.module.css";
import { paint } from "@/components/play/palette";
import { GameHud } from "@/games/kit/GameHud";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { BigTitle, Toy } from "@/games/pairs/toys";
import toys from "@/games/pairs/toys.module.css";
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
/** New is warm, seen is the cover's blue: the same two colours on the buttons, the stamps and the light at the sides. */
const HUE = { new: paint("amber"), seen: paint("blue") };

const NewIcon = () => (
  <svg viewBox="0 0 40 40" aria-hidden>
    <path d="M17 6 C18 16 21 19 31 20 C21 21 18 24 17 35 C16 24 13 21 3 20 C13 19 16 16 17 6 Z M32 4 C32.5 8 33.5 9 37 9.5 C33.5 10 32.5 11 32 15 C31.5 11 30.5 10 27 9.5 C30.5 9 31.5 8 32 4 Z" fill="#fff" />
  </svg>
);
const SeenIcon = () => (
  <svg viewBox="0 0 40 40" aria-hidden>
    <path d="M9 13 A14 14 0 1 1 6 22" fill="none" stroke="#fff" strokeWidth="5.2" strokeLinecap="round" />
    <path d="M5 4 V16 H17 Z" fill="#fff" stroke="#fff" strokeWidth="2.5" strokeLinejoin="round" />
  </svg>
);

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
      const key = e.key.toLowerCase();
      if (key === "arrowleft" || key === "n") answerRef.current(false);
      else if (key === "arrowright" || key === "s" || key === "y") answerRef.current(true);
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
  const fly = phase === "result" && last?.right ? (said ? "right" : "left") : undefined;
  const lean = drag > 24 ? "seen" : drag < -24 ? "new" : undefined;

  let prompt = "Seen it, or new?";
  if (phase === "ready") prompt = "Get ready";
  else if (phase === "over") prompt = lives <= 0 ? "Out of lives" : "Deck cleared!";

  const buttons = [
    { kind: "new", seen: false, label: "New", key: "←", Icon: NewIcon },
    { kind: "seen", seen: true, label: "Seen it", key: "→", Icon: SeenIcon },
  ] as const;

  return (
    <div className={s.game} data-testid="seenit" data-phase={phase} data-seen={card.seen} data-index={i}>
      <GameHud round={i + 1} rounds={CARDS} label="Card" prompt={prompt} score={score} timer={phase === "show" ? { key: `c${i}`, ms: card.ms, tone: "accent" } : null} lives={{ left: lives, total: LIVES }} />
      <div className={k.duo}>
        <div className={`${k.stage} ${s.stage}`} data-lean={lean ?? (fly ? (said ? "seen" : "new") : undefined)} data-phase={phase}>
          <span className={s.glow} data-side="new" style={HUE.new} aria-hidden />
          <span className={s.glow} data-side="seen" style={HUE.seen} aria-hidden />
          {/* What is left of the pack. */}
          <div className={s.deck} aria-hidden>
            {i + 2 < CARDS && <span />}
            {i + 1 < CARDS && <span />}
          </div>
          {phase !== "ready" && (
            <div
              key={`c${i}`}
              className={s.card}
              data-fly={fly}
              data-wrong={phase === "result" && !last?.right ? true : undefined}
              style={{ "--dx": `${drag}px`, "--rot": `${drag / 14}deg` } as CSSProperties}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              data-dragging={drag !== 0 || undefined}
            >
              <span className={`${toys.cream} ${s.paper}`} />
              <Toy shape={card.shape} colour={card.colour} className={s.toy} />
              {lean && (
                <span className={s.stamp} data-side={lean} style={HUE[lean]}>
                  {lean === "seen" ? "Seen it" : "New"}
                </span>
              )}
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
          {phase === "ready" && (
            <BigTitle ms={READY_MS} sub="The first one is always new">
              {CARDS} cards
            </BigTitle>
          )}
        </div>
        <div className={`${s.side} ${beside.roomy}`}>
          <div className={s.buttons}>
            {buttons.map(({ kind, seen, label, key, Icon }) => {
              const mine = phase === "result" && said === seen;
              // After a miss the other button was the right one.
              const should = phase === "result" && !last?.right && card.seen === seen;
              return (
                <button
                  key={kind}
                  type="button"
                  className={`${k.tile} ${s.btn}`}
                  style={mine || should ? undefined : HUE[kind]}
                  data-kind={kind}
                  data-testid={`seenit-${kind}`}
                  data-tone={should || (mine && last?.right) ? "good" : mine ? "bad" : undefined}
                  data-on={should || undefined}
                  data-rest={phase === "ready" || phase === "over" || undefined}
                  disabled={phase !== "show"}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    answer(seen);
                  }}
                  onClick={(e) => {
                    if (e.detail === 0) answer(seen);
                  }}
                >
                  <Icon />
                  {label}
                  <span className={`${k.keycap} ${s.key}`}>{key}</span>
                </button>
              );
            })}
          </div>
          <div className={k.foot} aria-live="polite">
            {phase === "result" && last?.right ? (
              <PointsLine points={last.points} parts={[`100`, `${last.speed} speed`, ...(last.reach ? [`${last.reach} reach`] : [])]} multiplier={last.multiplier} />
            ) : phase === "result" && last ? (
              <Miss>{lives > 0 ? `${lives} ${lives === 1 ? "life" : "lives"} left` : "No lives left"}</Miss>
            ) : (
              <p className={`${k.hint} ${beside.hint}`}>
                {phase === "over" ? `${answers.filter((a) => a.right).length} of ${answers.length} right` : "Swipe the card, or tap a button"}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
