"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { paint } from "@/components/play/palette";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { Fellow, type Mood } from "./Fellow";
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
  const [bursts, burst] = useBursts();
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
      if (p.right) {
        sfx.correct(0);
        const at = r.items.indexOf(r.imposter);
        burst({ x: at % 2 ? 75 : 25, y: at < 2 ? 28 : 74, tone: "great", sparks: 20, spread: 110 });
        setPhase("why");
      } else finishRound(p, null);
    },
    [phase, r, finishRound, burst],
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
      const n = Number(e.key);
      if (phase === "pick" && n >= 1 && n <= 4) choose(r.items[n - 1]!);
      else if (phase === "why" && n >= 1 && n <= 3) explain(r.reasons[n - 1]!);
      else if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, choose, explain, next, r]);

  const a = phase === "reveal" ? answers[index] : undefined;

  let prompt: ReactNode = "Which one doesn't belong?";
  if (phase === "why") prompt = <span className={s.found}>Got it! What do the other three share?</span>;
  else if (a?.right)
    prompt = (
      <PointsLine
        points={a.points}
        parts={["100 imposter", `${a.speed} speed`, ...(a.whyRight ? ["100 reason"] : [])]}
        multiplier={a.multiplier}
      />
    );
  else if (a) prompt = <Miss>{a.picked ? `${a.picked} fits in. The imposter was ${r.imposter}` : `Time's up · it was ${r.imposter}`}</Miss>;

  const streak = streakOf(answers, (x) => x.right && x.whyRight);
  const moodOf = (item: string): Mood => {
    if (phase === "pick") return "idle";
    if (item === r.imposter) return "imposter";
    return item === pick?.picked ? "sad" : "happy";
  };
  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={prompt}
        score={sumPoints(answers)}
        timer={phase === "pick" ? { key: `p${index}`, ms: PICK_MS } : phase === "why" ? { key: `w${index}`, ms: WHY_MS, tone: "accent" } : null}
        wins={answers.map((x) => x.right)}
      />
      <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
      <div className={k.duo}>
        <div className={s.lineup} key={`g${index}`} data-testid="imposter-grid" data-answer={r.imposter} data-reason={r.reason}>
          {r.items.map((item, n) => {
            const isImp = item === r.imposter;
            const state = phase === "pick" ? "idle" : isImp ? (pick?.right ? "found" : "answer") : item === pick?.picked ? "picked" : "group";
            return (
              <button key={item} type="button" className={s.tile} data-state={state} onClick={() => choose(item)} disabled={phase !== "pick"} style={{ ...paint(isImp && phase !== "pick" ? "ruby" : "teal"), animationDelay: `${n * 70}ms` }}>
                <span className={s.light} aria-hidden />
                <span className={k.keycap}>{n + 1}</span>
                <Fellow mood={moodOf(item)} turn={n} />
                <span className={s.word} data-long={item.length > 11 || undefined}>
                  {item}
                </span>
                {isImp && phase !== "pick" && (
                  <span className={s.stamp} aria-hidden>
                    Imposter
                  </span>
                )}
              </button>
            );
          })}
          <Bursts bursts={bursts} />
        </div>

        {/* The three reasons lie face down until the imposter is caught. */}
        <div className={s.side} key={`y${index}`}>
          <span className={s.whyLabel}>{phase !== "reveal" ? "The other three…" : a?.right ? (a.whyRight ? "Exactly:" : a.why ? "Not quite. The link:" : "Out of time. The link:") : "The link:"}</span>
          {r.reasons.map((why, n) => {
            const isIt = why === r.reason;
            if (phase === "pick" || (phase === "reveal" && !pick?.right && !isIt)) return <span key={why} className={s.closed} aria-hidden />;
            const state = phase === "why" ? "idle" : isIt ? "answer" : why === a?.why ? "picked" : "dim";
            return (
              <button key={why} type="button" className={`${k.option} ${s.reason}`} data-state={state} data-missed={(phase === "reveal" && isIt && !a?.whyRight) || undefined} onClick={() => explain(why)} disabled={phase !== "why"} style={{ animationDelay: `${n * 70}ms` }}>
                <span className={k.keycap}>{n + 1}</span>
                <span className={s.reasonText}>{why}</span>
              </button>
            );
          })}
          <div className={s.after}>
            {phase === "reveal" ? (
              <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
                {index + 1 < ROUNDS ? "Next four" : "See results"}
              </button>
            ) : (
              <p className={`${k.hint} ${k.keys}`}>Keys 1–4 pick the imposter, 1–3 the reason, Enter goes on.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
