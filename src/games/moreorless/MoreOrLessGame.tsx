"use client";

import { Spark } from "@/games/kit/Juice";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { comboMultiplier, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createChain, DATA_YEAR, formatPop, ratioText, ROUND_MS, scoreStep, type Step } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./MoreOrLess.module.css";

type Phase = "ask" | "reveal" | "over";
const REVEAL_MS = 1500;
const COUNT_MS = 700;

function useCountUp(target: number, run: boolean, key: string) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!run) {
      setV(0);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / COUNT_MS);
      setV(Math.round(target * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, run, key]);
  return v;
}

export function MoreOrLessGame({ seed, onFinish }: GameViewProps) {
  const chain = useMemo(() => createChain(seed), [seed]);
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<Phase>("ask");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  const stepsRef = useRef<Step[]>([]);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const a = chain[i]!;
  const b = chain[i + 1];

  useEffect(() => {
    if (i === 0) gameStart.current = performance.now();
  }, [i]);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const all = stepsRef.current;
    onFinish({ perfect: all.every((a) => a.correct),
      score: sumPoints(all),
      rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
      durationMs: Math.round(performance.now() - gameStart.current),
    });
  }, [onFinish]);

  const choose = useCallback(
    (ans: Answer | null) => {
      if (phase !== "ask" || !b) return;
      const streak = stepsRef.current.length; // the chain ends at the first miss, so every earlier step was right
      const st = scoreStep(a, b, ans, streak);
      stepsRef.current = [...stepsRef.current, st];
      setSteps(stepsRef.current);
      setAnswer(ans);
      setPhase(st.correct ? "reveal" : "over");
      if (st.correct) sfx.correct(Math.min(5, streak));
      else sfx.wrong();
    },
    [phase, a, b],
  );

  // Question timer.
  useEffect(() => {
    if (phase !== "ask") return;
    const id = window.setTimeout(() => choose(null), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [phase, i, choose]);

  useEffect(() => {
    if (phase === "reveal") {
      const id = window.setTimeout(() => {
        if (i + 2 >= chain.length) {
          finish();
          return;
        }
        setI((n) => n + 1);
        setAnswer(null);
        setPhase("ask");
      }, REVEAL_MS);
      return () => window.clearTimeout(id);
    }
    if (phase === "over") {
      const id = window.setTimeout(finish, 2600);
      return () => window.clearTimeout(id);
    }
  }, [phase, i, chain.length, finish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowUp" || e.key.toLowerCase() === "m") choose("more");
      if (e.key === "ArrowDown" || e.key.toLowerCase() === "f") choose("fewer");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choose]);

  const shownB = useCountUp(b?.pop ?? 0, phase !== "ask", `${i}`);
  const correct = steps.length ? steps[steps.length - 1]!.correct : false;
  const streak = steps.filter((x) => x.correct).length;
  const mult = comboMultiplier(streak);

  return (
    <div className={s.game}>
      <GameHud
        round={streak}
        label="Streak"
        prompt={
          phase === "ask" ? (
            <>
              More or fewer people than <b>{a.name}</b>?
            </>
          ) : phase === "reveal" ? (
            <span className={s.good}>Correct · +{steps[steps.length - 1]?.points}</span>
          ) : answer === null ? (
            <span className={s.bad}>Time's up</span>
          ) : (
            <span className={s.bad}>Wrong · streak ends at {streak}</span>
          )
        }
        score={sumPoints(steps)}
        timer={phase === "ask" ? { key: `q${i}`, ms: ROUND_MS, tone: "neutral" } : null}
      />
      <div className={s.duel} data-phase={phase} key={`d${i}`}>
        {phase === "reveal" && steps[steps.length - 1]?.correct && <Spark tone="good" sparks={14} spread={100} />}
        <div className={s.card} data-side="a">
          <span className={s.eyebrow}>Population</span>
          <span className={s.name}>{a.name}</span>
          <span className={`${s.pop} num`}>{a.pop.toLocaleString("en-US")}</span>
          <span className={s.approx}>{formatPop(a.pop)}</span>
        </div>
        <div className={s.vs} aria-hidden>
          vs
        </div>
        {b && (
          <div className={s.card} data-side="b" data-verdict={phase === "ask" ? undefined : correct ? "right" : "wrong"}>
            <span className={s.eyebrow}>Has</span>
            <span className={s.name}>{b.name}</span>
            {phase === "ask" ? (
              <div className={s.buttons}>
                <button type="button" className={s.btn} data-kind="more" onClick={() => choose("more")}>
                  <span aria-hidden>▲</span> More
                </button>
                <button type="button" className={s.btn} data-kind="fewer" onClick={() => choose("fewer")}>
                  <span aria-hidden>▼</span> Fewer
                </button>
              </div>
            ) : (
              <>
                <span className={`${s.pop} num`} data-testid="mol-b-pop">
                  {shownB.toLocaleString("en-US")}
                </span>
                <span className={s.approx}>
                  {ratioText(a, b)} · you said {answer ?? "nothing"}
                </span>
              </>
            )}
          </div>
        )}
      </div>
      <p className={s.hint}>
        {mult > 1 ? `Combo ×${mult.toFixed(1)} · ` : ""}One wrong answer ends the run. Keys: ↑ more, ↓ fewer. World Bank figures, {DATA_YEAR}.
      </p>
    </div>
  );
}
