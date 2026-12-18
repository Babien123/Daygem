"use client";

import { type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { KnowledgeBurst } from "@/games/kit/knowledge-burst";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps } from "@/platform/types";
import { type Answer, compactRounds, createDeck, scoreCard, SPRINT_MS, WRONG_MS } from "./logic";
import s from "./FactOrFiction.module.css";

type Phase = "ask" | "right" | "wrong" | "over";
const SWIPE_PX = 70;

export function FactOrFictionGame({ seed, onFinish }: GameViewProps) {
  const deck = useMemo(() => createDeck(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ask");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [left, setLeft] = useState(SPRINT_MS);
  const [drag, setDrag] = useState(0);
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const startAt = useRef(0);
  const finished = useRef(false);
  const dragFrom = useRef<number | null>(null);
  const card = deck[index]!;

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    setPhase("over");
    const all = answersRef.current;
    window.setTimeout(() => onFinish({ score: sumPoints(all), rounds: compactRounds(all), durationMs: SPRINT_MS }), 900);
  }, [onFinish]);

  const answer = useCallback(
    (said: boolean) => {
      if (phase !== "ask" || finished.current) return;
      const a = scoreCard(card, said, performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.right));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setDrag(0);
      setPhase(a.right ? "right" : "wrong");
    },
    [phase, card],
  );

  // The sprint clock: one timeout for the end, an interval for the seconds display.
  const finishRef = useRef(finish);
  finishRef.current = finish;
  useEffect(() => {
    startAt.current = performance.now();
    shownAt.current = startAt.current;
    const end = window.setTimeout(() => finishRef.current(), SPRINT_MS);
    const tick = window.setInterval(() => setLeft(Math.max(0, SPRINT_MS - (performance.now() - startAt.current))), 200);
    return () => {
      window.clearTimeout(end);
      window.clearInterval(tick);
    };
  }, []);

  // After an answer: a quick beat when right, time to read the reason when wrong.
  useEffect(() => {
    if (phase !== "right" && phase !== "wrong") return;
    const id = window.setTimeout(
      () => {
        if (finished.current) return;
        if (index + 1 >= deck.length) return finishRef.current();
        setIndex(index + 1);
        setPhase("ask");
        shownAt.current = performance.now();
      },
      phase === "right" ? 260 : WRONG_MS,
    );
    return () => window.clearTimeout(id);
  }, [phase, index, deck.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "f") answer(false);
      else if (e.key === "ArrowRight" || e.key.toLowerCase() === "t") answer(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answer]);

  const onDown = (e: ReactPointerEvent) => {
    if (phase !== "ask") return;
    dragFrom.current = e.clientX;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: ReactPointerEvent) => {
    if (dragFrom.current === null) return;
    setDrag(e.clientX - dragFrom.current);
  };
  const onUp = () => {
    if (dragFrom.current === null) return;
    dragFrom.current = null;
    if (drag > SWIPE_PX) answer(true);
    else if (drag < -SWIPE_PX) answer(false);
    else setDrag(0);
  };

  const last = answers[answers.length - 1];
  const shown = phase === "ask" ? undefined : last;
  const streak = streakOf(answers, (x) => x.right);
  const secs = Math.ceil(left / 1000);

  let prompt: ReactNode = "Fact or fiction?";
  if (phase === "over") prompt = <span className={s.good}>Time! {answers.filter((a) => a.right).length} right</span>;
  else if (shown?.right) prompt = <PointsLine points={shown.points} parts={["100 right", `${shown.speed} speed`]} multiplier={shown.multiplier} />;
  else if (shown)
    prompt = (
      <span className={s.bad}>
        <MissSound />
        Nope · it&apos;s {card.truth ? "a fact" : "fiction"}
      </span>
    );

  const tilt = Math.max(-1, Math.min(1, drag / 160));
  const lean = drag > 24 ? "fact" : drag < -24 ? "fiction" : undefined;

  return (
    <div className={s.game} data-testid="factorfiction" data-phase={phase} data-truth={phase === "ask" ? String(card.truth) : ""}>
      <GameHud round={index + 1} label="Card" prompt={prompt} score={sumPoints(answers)} timer={{ key: "sprint", ms: SPRINT_MS }} />
      <div className={s.meta}>
        <span className={s.clock} data-low={secs <= 10 || undefined}>
          <span className="num">{secs}</span>s
        </span>
        <span className={s.streak} data-hot={streak >= 3 || undefined} key={streak}>
          {streak >= 2 ? `${streak} in a row` : "\u00a0"}
        </span>
      </div>
      <div className={s.table}>
        <span className={s.under} aria-hidden />
        <div
          key={`c${index}`}
          className={s.card}
          data-state={phase === "ask" ? lean ?? "idle" : phase === "over" ? "idle" : shown?.right ? "right" : "wrong"}
          data-said={shown ? (shown.said ? "fact" : "fiction") : undefined}
          data-tier={card.tier}
          style={{ "--dx": `${drag}px`, "--rot": `${tilt * 8}deg` } as CSSProperties}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          <span className={s.stampFact} aria-hidden style={{ opacity: lean === "fact" ? Math.min(1, (drag - 24) / 60) : 0 }}>
            Fact
          </span>
          <span className={s.stampFiction} aria-hidden style={{ opacity: lean === "fiction" ? Math.min(1, (-drag - 24) / 60) : 0 }}>
            Fiction
          </span>
          <span className={s.text}>{card.text}</span>
          {shown && (
            <span className={s.verdict} data-truth={card.truth}>
              {card.truth ? "Fact" : "Fiction"}
            </span>
          )}
          {shown && (!shown.right || card.tier === 3) && <span className={s.why}>{card.why}</span>}
          {shown?.right && <KnowledgeBurst color={card.truth ? "#4fbf8b" : "#c7b66a"} sparks={12} />}
        </div>
      </div>
      <div className={s.buttons}>
        <button type="button" className={s.btn} data-kind="fiction" onClick={() => answer(false)} disabled={phase !== "ask"}>
          <span className={s.arrow} aria-hidden>
            ←
          </span>
          Fiction
        </button>
        <button type="button" className={s.btn} data-kind="fact" onClick={() => answer(true)} disabled={phase !== "ask"}>
          Fact
          <span className={s.arrow} aria-hidden>
            →
          </span>
        </button>
      </div>
      <p className={s.hint}>Swipe the card or tap. Arrow keys (or F and T) work too.</p>
    </div>
  );
}
