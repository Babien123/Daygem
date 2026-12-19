"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { ComboMeter, Spark } from "@/games/kit/Juice";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, PICK_MS, ROUNDS, scorePick, scoreRound, WHY_MS } from "./logic";
import s from "./Imposter.module.css";

type Phase = "pick" | "why" | "reveal";

export function ImposterGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("pick");
  const [pick, setPick] = useState<ReturnType<typeof scorePick> | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;

  const finishRound = useCallback(
    (p: ReturnType<typeof scorePick>, why: string | null) => {
      const a = scoreRound(r, p, why, streakOf(answersRef.current, (x) => x.right && x.whyRight));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
    },
    [r],
  );

  const choose = useCallback(
    (item: string | null) => {
      if (phase !== "pick") return;
      const p = scorePick(r, item, performance.now() - shownAt.current);
      setPick(p);
      if (p.right) setPhase("why");
      else finishRound(p, null);
    },
    [phase, r, finishRound],
  );

  const explain = useCallback(
    (why: string | null) => {
      if (phase !== "why" || !pick) return;
      finishRound(pick, why);
    },
    [phase, pick, finishRound],
  );

  // Round timers call the latest handler through refs (a stale closure would see the old phase).
  const chooseRef = useRef(choose);
  chooseRef.current = choose;
  const explainRef = useRef(explain);
  explainRef.current = explain;

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => chooseRef.current(null), PICK_MS);
    return () => window.clearTimeout(id);
  }, [index]);
  useEffect(() => {
    if (phase !== "why") return;
    const id = window.setTimeout(() => explainRef.current(null), WHY_MS);
    return () => window.clearTimeout(id);
  }, [phase, index]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      setPick(null);
      setPhase("pick");
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({ perfect: all.every((a) => a.right), score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = Number(e.key);
      if (phase === "pick" && k >= 1 && k <= 4) choose(r.items[k - 1]!);
      else if (phase === "why" && k >= 1 && k <= 3) explain(r.reasons[k - 1]!);
      else if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, choose, explain, next, r]);

  const a = phase === "reveal" ? answers[index] : undefined;

  let prompt: ReactNode = "Which one doesn't belong?";
  if (phase === "why") prompt = <span className={s.good}>Right! Now, what do the other three share?</span>;
  else if (a?.right)
    prompt = (
      <PointsLine
        points={a.points}
        parts={["100 imposter", `${a.speed} speed`, ...(a.whyRight ? ["100 reason"] : [])]}
        multiplier={a.multiplier}
      />
    );
  else if (a)
    prompt = (
      <span className={s.bad}>
        <MissSound />
        {a.picked ? `${a.picked} fits in. The imposter was ${r.imposter}` : `Time's up · it was ${r.imposter}`}
      </span>
    );

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={prompt}
        score={sumPoints(answers)}
        timer={phase === "pick" ? { key: `p${index}`, ms: PICK_MS } : phase === "why" ? { key: `w${index}`, ms: WHY_MS, tone: "accent" } : null}
      />
      <ComboMeter streak={streakOf(answers, (x) => x.right && x.whyRight)} multiplier={comboMultiplier(streakOf(answers, (x) => x.right && x.whyRight))} />
      <div className={s.grid} key={`g${index}`} data-testid="imposter-grid" data-answer={r.imposter} data-reason={r.reason}>
        {r.items.map((item, k) => {
          const isImp = item === r.imposter;
          const state = phase === "pick" ? "idle" : isImp ? (pick?.right ? "found" : "answer") : item === pick?.picked ? "picked" : "group";
          return (
            <button key={item} type="button" className={s.tile} data-state={state} onClick={() => choose(item)} disabled={phase !== "pick"} style={{ animationDelay: `${k * 60}ms` }}>
              <span className={s.key}>{k + 1}</span>
              <span className={s.word}>{item}</span>
              {state === "found" && <span className={s.stamp}>Imposter</span>}
              {state === "found" && <Spark tone="good" />}
            </button>
          );
        })}
      </div>
      {phase !== "pick" && (
        <div className={s.why} key={`y${index}`}>
          {phase === "why" ? (
            <>
              <span className={s.whyLabel}>The other three…</span>
              {r.reasons.map((why, k) => (
                <button key={why} type="button" className={s.reason} onClick={() => explain(why)} style={{ animationDelay: `${k * 60}ms` }}>
                  <span className={s.key}>{k + 1}</span>
                  {why}
                </button>
              ))}
            </>
          ) : (
            <div className={s.reveal} data-ok={a?.whyRight || undefined}>
              <span className={s.whyLabel}>{a?.right ? (a.whyRight ? "Exactly:" : a.why ? "Not quite. The link:" : "Out of time. The link:") : "The link:"}</span>
              <span className={s.reasonText}>{r.reason}</span>
              <button type="button" className={s.primary} onClick={next} ref={focusNoScroll}>
                {index + 1 < ROUNDS ? "Next four" : "See results"}
              </button>
            </div>
          )}
        </div>
      )}
      <p className={s.hint}>Keys 1–4 pick the imposter, 1–3 the reason, Enter goes on.</p>
    </div>
  );
}
