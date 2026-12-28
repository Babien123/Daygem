"use client";

import { type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { paint } from "@/components/play/palette";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { Miss } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { comboLevel, sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { type Answer, type Card, compactRounds, createDeck, scoreCard, SPRINT_MS, WRONG_MS } from "./logic";
import { Drawing, hueOf, pictureOf } from "./Picture";
import { Seal } from "./Seal";
import s from "./FactOrFiction.module.css";

type Phase = "ask" | "right" | "wrong" | "over";
const SWIPE_PX = 70;
/** How far a card leans to its side when it was tapped there and not dragged. */
const LEAN_PX = 30;
const RING = 2 * Math.PI * 19;

const hue = (card: Card | undefined) => (card ? paint(hueOf(pictureOf(card.text))) : undefined);

/** The face of a card: its picture and the statement. */
function Face({ card, children }: { card: Card; children?: ReactNode }) {
  return (
    <>
      <span className={s.art}>
        <Drawing of={pictureOf(card.text)} className={s.drawing} />
      </span>
      <span className={s.text} data-len={card.text.length > 66 ? "long" : card.text.length > 38 ? "mid" : "short"}>
        {card.text}
      </span>
      {children}
    </>
  );
}

export function FactOrFictionGame({ seed, onFinish }: GameViewProps) {
  const deck = useMemo(() => createDeck(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ask");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [left, setLeft] = useState(SPRINT_MS);
  const [drag, setDrag] = useState(0);
  const [held, setHeld] = useState(false);
  const [bursts, burst] = useBursts();
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const startAt = useRef(0);
  const finished = useRef(false);
  const dragFrom = useRef<number | null>(null);
  /** Where the last card stood when it was let go: it flies on from there. */
  const from = useRef(0);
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
      setHeld(false);
      if (a.right) {
        const lean = said ? LEAN_PX : -LEAN_PX;
        from.current = Math.abs(dragNow.current) > LEAN_PX ? dragNow.current : lean;
        setDrag(from.current);
        sfx.correct(comboLevel(a.multiplier));
        burst({ x: said ? 88 : 12, y: 92, tone: a.multiplier >= 1.5 ? "great" : "good", sparks: 14, spread: 90 });
      } else {
        // It has to be read now, so it goes back to the middle.
        setDrag(0);
        sfx.wrong();
      }
      setPhase(a.right ? "right" : "wrong");
    },
    [phase, card, burst],
  );
  const dragNow = useRef(0);
  dragNow.current = drag;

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
        if (phase === "wrong") from.current = 0;
        setIndex(index + 1);
        setPhase("ask");
        setDrag(0);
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
    setHeld(true);
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: ReactPointerEvent) => {
    if (dragFrom.current === null) return;
    setDrag(e.clientX - dragFrom.current);
  };
  const onUp = () => {
    if (dragFrom.current === null) return;
    dragFrom.current = null;
    setHeld(false);
    if (drag > SWIPE_PX) answer(true);
    else if (drag < -SWIPE_PX) answer(false);
    else setDrag(0);
  };

  const last = answers[answers.length - 1];
  const shown = phase === "ask" ? undefined : last;
  const streak = streakOf(answers, (x) => x.right);
  /** How long the run was that this miss ended. */
  const lost = phase === "wrong" ? streakOf(answers.slice(0, -1), (x) => x.right) : 0;
  const secs = Math.ceil(left / 1000);
  const right = answers.filter((a) => a.right).length;
  const gone = index > 0 ? { card: deck[index - 1]!, answer: answers[index - 1]! } : null;

  let said: ReactNode = "Fact or fiction?";
  if (phase === "over") said = <b className={s.time}>Time!</b>;
  else if (shown && !shown.right) said = <Miss silent>Nope · it&apos;s {card.truth ? "a fact" : "fiction"}</Miss>;
  const prompt = (
    <span className={s.prompt}>
      <span className={s.clock} data-low={secs <= 10 || undefined} aria-hidden>
        <svg viewBox="0 0 48 48">
          <circle cx="24" cy="24" r="19" fill="var(--room-lo)" stroke="var(--room-b)" strokeWidth="6" />
          <circle cx="24" cy="24" r="19" fill="none" stroke={secs <= 10 ? "#ff5470" : "#ffd257"} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${(RING * left) / SPRINT_MS} ${RING}`} transform="rotate(-90 24 24)" />
        </svg>
        <b className="num">{secs}</b>
      </span>
      {said}
    </span>
  );

  // 0 while the card lies still, 1 when it is far enough out to be let go.
  const pull = phase === "ask" ? Math.min(1, Math.max(0, (Math.abs(drag) - 14) / (SWIPE_PX - 14))) : 0;
  const side = drag > 0;

  const button = (said: boolean) => (
    <button
      type="button"
      className={`${k.option} ${s.btn} ${said ? s.fact : s.fiction}`}
      data-kind={said ? "fact" : "fiction"}
      data-state={phase === "wrong" ? (said === card.truth ? "answer" : "picked") : "idle"}
      data-lean={(pull > 0.3 && side === said) || (phase === "right" && last?.said === said) || undefined}
      onClick={() => answer(said)}
      disabled={phase !== "ask"}
    >
      <span className={k.keycap} aria-hidden>
        {said ? "→" : "←"}
      </span>
      <svg className={s.sign} viewBox="0 0 48 48" aria-hidden>
        <circle cx="24" cy="26" r="21" fill={said ? "var(--good-lo)" : "var(--bad-lo)"} />
        <circle cx="24" cy="23" r="21" fill="#fff" />
        <path d={said ? "M14.500 23.5L21.500 30.5L34 16.5" : "M16.500 15.5L31.500 30.5M31.500 15.5L16.500 30.5"} fill="none" stroke={said ? "var(--good-b)" : "var(--bad-b)"} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {said ? "Fact" : "Fiction"}
      <span className={s.pile} aria-hidden>
        {answers
          .flatMap((a, i) => (a.right && a.said === said ? [i] : []))
          .slice(-9)
          .map((i) => (
            <i key={i} style={hue(deck[i])} />
          ))}
      </span>
    </button>
  );

  return (
    <div className={s.game} data-testid="factorfiction" data-phase={phase} data-truth={phase === "ask" ? String(card.truth) : ""}>
      <GameHud round={index + 1} label="Card" prompt={prompt} score={sumPoints(answers)} timer={{ key: "sprint", ms: SPRINT_MS }} />
      {lost >= 2 ? (
        <p className={s.lost} aria-live="polite">
          <span className={s.pips} data-max={lost > 5 || undefined} aria-hidden>
            {Array.from({ length: 5 }, (_, i) => (
              <i key={i} data-off={i < lost - 1 || undefined} style={{ "--i": i } as CSSProperties} />
            ))}
          </span>
          Combo lost
        </p>
      ) : (
        <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
      )}

      <div className={`${k.wings} ${s.wings}`}>
        <div className={s.deck}>
          <span key={`b${index}`} className={s.under} data-deep style={hue(deck[index + 2])} aria-hidden />
          <span className={s.under} style={hue(deck[index + 1])} aria-hidden />
          <div
            key={`c${index}`}
            className={s.card}
            data-state={phase === "right" || phase === "wrong" ? phase : "idle"}
            data-first={index === 0 || undefined}
            data-held={held || undefined}
            data-over={phase === "over" || undefined}
            style={{ ...hue(card), "--dx": `${drag}px`, "--rot": `${Math.max(-1, Math.min(1, drag / 160)) * 9}deg`, "--pull": pull } as CSSProperties}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            {pull > 0 && <span className={s.wash} data-fact={side || undefined} aria-hidden />}
            <Face card={card}>{phase === "wrong" && <span className={s.why}>{card.why}</span>}</Face>
            {pull > 0 && <Seal truth={side} className={s.promise} />}
            {(phase === "right" || phase === "wrong") && <Seal truth={card.truth} className={s.seal} />}
          </div>
          {gone && (
            <div key={`g${index}`} className={`${s.card} ${s.gone}`} data-side={gone.answer.said ? "fact" : "fiction"} data-right={gone.answer.right || undefined} style={{ ...hue(gone.card), "--dx": `${from.current}px` } as CSSProperties} aria-hidden>
              <Face card={gone.card} />
              <Seal truth={gone.card.truth} className={s.seal} />
            </div>
          )}
          {phase === "over" && (
            <div className={s.final}>
              <b className="num">{right}</b>
              right
            </div>
          )}
          <Bursts bursts={bursts} />
        </div>
        {button(false)}
        {button(true)}
      </div>
      <p className={`${k.hint} ${s.hint}`}>
        Swipe the card or tap.<span className={k.keys}> Arrow keys (or F and T) work too.</span>
      </p>
    </div>
  );
}
