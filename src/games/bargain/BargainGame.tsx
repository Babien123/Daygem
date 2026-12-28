"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { ComboMeter, Spark } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createQuestions, ROUND_MS_BY, ROUNDS, scoreAnswer } from "./logic";
import s from "./Bargain.module.css";

/** A price tag's outline in a 1 by 1 box: a roof with the hole in it, round corners. */
const TAG = "M.45 .022Q.5 .002 .55 .022L.95 .175Q1 .195 1 .255V.915Q1 1 .925 1H.075Q0 1 0 .915V.255Q0 .195 .05 .175Z";
/** The sticker's edge: eighteen soft points. */
const STAR = Array.from({ length: 36 }, (_, i) => {
  const a = (i * Math.PI) / 18;
  const r = i % 2 ? 42.5 : 49;
  return `${i ? "L" : "M"}${(50 + Math.sin(a) * r).toFixed(2)} ${(50 - Math.cos(a) * r).toFixed(2)}`;
}).join("") + "Z";

/** The money and the percentages in a line, a size bigger than the words. */
function Figures({ text }: { text: string }) {
  return text.split(/(\$[\d.]*\d|[\d.]+%)/).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part));
}

/** One side of the tag: a slab in the tag's shape with its edge below it. */
function Side({ back, children }: { back?: boolean; children: React.ReactNode }) {
  return (
    <div className={s.face} data-back={back || undefined}>
      <span className={s.edge} />
      <span className={s.paper} />
      <svg viewBox="0 0 40 40" className={s.eyelet} aria-hidden>
        <circle cx="20" cy="20" r="16.5" />
        <circle cx="20" cy="20" r="9.5" />
      </svg>
      <div className={s.words}>{children}</div>
    </div>
  );
}

export function BargainGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const qs = useMemo(() => createQuestions(seed, difficulty), [seed, difficulty]);
  const ROUND_MS = ROUND_MS_BY[difficulty];
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const q = qs[index]!;
  const a = answers.length > index ? answers[index] : undefined;

  const pick = useCallback(
    (choice: number | null) => {
      if (answersRef.current.length > index) return;
      const res = scoreAnswer(q, choice, performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.right), ROUND_MS);
      answersRef.current = [...answersRef.current, res];
      setAnswers(answersRef.current);
    },
    [q, index, ROUND_MS],
  );
  const pickRef = useRef(pick);
  pickRef.current = pick;

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => pickRef.current(null), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index, ROUND_MS]);

  const next = useCallback(() => {
    if (answersRef.current.length <= index) return;
    if (index + 1 < ROUNDS) return setIndex(index + 1);
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);
  const nextRef = useRef(next);
  nextRef.current = next;

  // Move on by itself after a moment; a wrong answer stays up longer so the working can be read.
  useEffect(() => {
    if (!a) return;
    const id = window.setTimeout(() => nextRef.current(), a.right ? 1500 : 2800);
    return () => window.clearTimeout(id);
  }, [a]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (a) {
        if (e.key === "Enter" || e.key === " ") next();
        return;
      }
      const n = Number(e.key);
      if (n >= 1 && n <= q.options.length) pick(n - 1);
      if (q.kind === "deal" && e.key === "ArrowLeft") pick(0);
      if (q.kind === "deal" && e.key === "ArrowRight") pick(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [a, next, pick, q]);

  const deal = q.kind === "deal";
  /** "Was $80, now $60." and "What percent off?" */
  const cut = q.text.lastIndexOf(". ") + 1;
  const [facts, ask] = [q.text.slice(0, cut), q.text.slice(cut).trim()];
  const [first, ...rest] = q.tag.split(" ");
  const streak = streakOf(answers, (x) => x.right);

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={!a ? "Quick, in your head" : a.right ? <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} /> : <Miss>{a.picked === null ? "Time's up" : "Not quite · +0"}</Miss>}
        score={sumPoints(answers)}
        timer={!a ? { key: `t${index}`, ms: ROUND_MS } : null}
        wins={answers.map((x) => x.right)}
      />

      <div className={k.duo}>
        <div className={`${k.stage} ${s.shop}`}>
          <svg width="0" height="0" className={s.defs} aria-hidden>
            <clipPath id="bargain-tag" clipPathUnits="objectBoundingBox">
              <path d={TAG} />
            </clipPath>
          </svg>
          <div className={s.hang} key={index}>
            <div className={s.sway}>
              <svg viewBox="0 0 20 100" preserveAspectRatio="none" className={s.string} aria-hidden>
                <path d="M10 0C3 34 5 72 8.5 100M10 0C16 34 15 72 11.5 100" />
              </svg>
              <div className={s.tag} data-testid="bargain-question" data-kind={q.kind} data-answer={q.answer} data-result={a ? (a.right ? "right" : "wrong") : undefined}>
                <div className={s.flip}>
                  <Side>
                    <p className={s.text}>
                      {facts && (
                        <span className={s.facts} data-long={facts.length > 44 || undefined}>
                          <Figures text={facts} />{" "}
                        </span>
                      )}
                      <span className={s.ask}>
                        <Figures text={ask} />
                      </span>
                    </p>
                    <span className={s.sticker}>
                      <svg viewBox="0 0 100 100" aria-hidden>
                        <path d={STAR} />
                        <circle cx="50" cy="50" r="36.5" />
                        <path d="M21 41a31 31 0 0 1 22-20" />
                      </svg>
                      <span>
                        <b style={{ ["--n" as string]: first!.length }}>{first}</b> {rest.join(" ")}
                      </span>
                    </span>
                  </Side>
                  <Side back>
                    {a && (
                      <p className={s.sold} aria-live="polite">
                        <span>{a.right ? "Sold!" : "It was"}</span>
                        <b data-long={deal || undefined}>{q.options[q.answer]}</b>
                        <span className={s.why}>{q.why}</span>
                      </p>
                    )}
                  </Side>
                </div>
                {a?.right && <Spark tone="great" sparks={18} spread={150} />}
              </div>
            </div>
          </div>
        </div>

        <div className={s.side}>
          <div className={s.options} key={index} data-deal={deal || undefined} data-testid="bargain-options">
            {q.options.map((o, n) => {
              const d = q.deals?.[n];
              return (
                <button
                  key={n}
                  type="button"
                  className={`${k.option} ${s.option}`}
                  data-state={!a ? undefined : n === q.answer ? "answer" : n === a.picked ? "picked" : "dim"}
                  style={{ ["--at" as string]: `${220 + n * 60}ms` }}
                  onPointerDown={(e) => {
                    if (e.pointerType === "mouse" && e.button !== 0) return;
                    e.preventDefault();
                    if (!a) pick(n);
                    else next();
                  }}
                  onClick={(e) => e.detail === 0 && (a ? next() : pick(n))}
                  aria-label={o}
                >
                  <span className={`${k.keycap} ${s.key}`}>{deal ? (n === 0 ? "←" : "→") : n + 1}</span>
                  <span className={s.punch} aria-hidden />
                  {d && (
                    <span className={s.pack} style={{ ["--per" as string]: d.qty <= 3 ? d.qty : d.qty <= 6 ? 3 : d.qty <= 8 ? 4 : 5 }} aria-hidden>
                      {Array.from({ length: d.qty }, (_, i) => (
                        <svg key={i} viewBox="0 0 24 24">
                          <circle cx="12" cy="13.5" r="9.6" fill="#ff8a1f" />
                          <path d="M4.2 19.1a9.6 9.6 0 0 0 17.2-7.3 9.6 9.6 0 0 1-17.2 7.3Z" fill="#dd5a07" />
                          <path d="M12.2 5.4C12.6 2.6 15 1.2 18 1.5c-.2 2.9-2.5 4.5-5.8 3.9Z" fill="#46c23a" />
                          <ellipse cx="8.4" cy="9.8" rx="2.7" ry="1.7" transform="rotate(-34 8.4 9.8)" fill="#ffe3b0" />
                        </svg>
                      ))}
                    </span>
                  )}
                  <span>{o}</span>
                </button>
              );
            })}
          </div>
          <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
          <p className={`${k.hint} ${s.hint}`}>{a ? "Tap the answers to go on" : deal ? "Work out the price per item" : "One is right, the others are classic slips"}</p>
        </div>
      </div>
    </div>
  );
}
