"use client";

import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { Burst, NumberPad, type PadKey, SprintClock, typeKey, useSprint } from "@/games/kit/numbersKit";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, asText, createEquations, scoreAnswer, TIME_BY } from "./logic";
import s from "./Solve.module.css";

type Phase = "ask" | "right" | "wrong";

/** Shrinks the equation's font until it fits on one line. */
function useFit(dep: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.fontSize = "";
      const max = el.parentElement!.clientWidth - 40;
      const base = Number.parseFloat(getComputedStyle(el).fontSize);
      // Sum the pieces: a centred flex row hides half of its overflow from scrollWidth.
      const need = [...el.children].reduce((w, c) => w + c.getBoundingClientRect().width + Number.parseFloat(getComputedStyle(c).marginLeft) + Number.parseFloat(getComputedStyle(c).marginRight), 0);
      if (need > max) el.style.fontSize = `${Math.max(18, Math.floor((base * max) / need))}px`;
    };
    fit();
    // Web fonts can arrive after the first layout and make the line wider.
    void document.fonts?.ready.then(fit);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [dep]);
  return ref;
}

export function SolveGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const eqs = useMemo(() => createEquations(seed, difficulty), [seed, difficulty]);
  const TOTAL = TIME_BY[difficulty];
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [phase, setPhase] = useState<Phase>("ask");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [over, setOver] = useState(false);
  const [burst, setBurst] = useState(0);
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const e = eqs[Math.min(index, eqs.length - 1)]!;
  const fitRef = useFit(`${index}|${typed}|${phase}`);

  const sprint = useSprint(TOTAL, () => setOver(true));

  useEffect(() => {
    gameStart.current = performance.now();
    shownAt.current = performance.now();
  }, []);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const all = answersRef.current;
      onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
    }, 1600);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  useEffect(() => {
    if (over || phase === "ask") return;
    const id = window.setTimeout(
      () => {
        if (index + 1 >= eqs.length) return setOver(true);
        setIndex(index + 1);
        setTyped("");
        setPhase("ask");
        shownAt.current = performance.now();
      },
      phase === "right" ? 620 : 1300,
    );
    return () => window.clearTimeout(id);
  }, [phase, over, index, eqs.length]);

  const submit = useCallback(() => {
    if (over || phase !== "ask" || typed === "" || typed === "-") return;
    const a = scoreAnswer(e, Number(typed), performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.right));
    answersRef.current = [...answersRef.current, a];
    setAnswers(answersRef.current);
    setPhase(a.right ? "right" : "wrong");
    if (a.right) setBurst((b) => b + 1);
  }, [over, phase, typed, e]);

  const onKey = (k: PadKey) => {
    if (over || phase !== "ask") return;
    if (k === "ok") return submit();
    setTyped((t) => typeKey(t, k, 2));
  };

  const last = answers[answers.length - 1];
  const right = answers.filter((a) => a.right).length;
  const streak = streakOf(answers, (a) => a.right);
  const shown = typed.replace("-", "−");

  return (
    <div className={s.game}>
      <GameHud
        round={right}
        label="Solved"
        prompt={
          over ? (
            "Time!"
          ) : phase !== "ask" && last ? (
            <PointsLine points={last.points} parts={[`${last.base} solved`, `${last.speed} speed`]} multiplier={last.multiplier} missText="+0 · combo lost" />
          ) : streak >= 2 ? (
            `${streak} in a row`
          ) : (
            "Find x"
          )
        }
        score={sumPoints(answers)}
        timer={null}
      />
      <SprintClock left={sprint.left} total={TOTAL} />
      <div className={s.stage} data-testid="solve-stage" data-x={e.x} data-phase={phase} data-tier={e.tier} aria-label={asText(e)} role="img">
        <Burst k={burst} big={e.tier >= 2} />
        {!over ? (
          <>
            <span className={s.level} data-tier={e.tier}>
              {["One step", "Two steps", "Brackets & division", "Both sides"][e.tier]}
            </span>
            <div className={`${s.eq} num`} key={index} ref={fitRef}>
              {e.parts.map((p, i) => (
                <Fragment key={i}>
                  {p && <span className={s.part}>{p}</span>}
                  {i < e.parts.length - 1 && shown !== "" && /\d$/.test(p) && <span className={s.dot}>·</span>}
                  {i < e.parts.length - 1 && (
                    <span className={s.x} data-empty={typed === "" || undefined} data-state={phase === "ask" ? undefined : phase} data-mirror={i > 0 || undefined}>
                      {shown || "x"}
                    </span>
                  )}
                </Fragment>
              ))}
            </div>
            <div className={s.caption}>
              {phase === "right" ? (
                <span className={s.ok}>{e.check} ✓</span>
              ) : phase === "wrong" ? (
                <span className={s.no}>
                  x = <b>{String(e.x).replace("-", "−")}</b>
                </span>
              ) : (
                <span className={s.dim}>Type x and press ✓</span>
              )}
            </div>
          </>
        ) : (
          <span className={s.final}>
            {right} solved · {answers.length - right} missed
          </span>
        )}
      </div>
      <NumberPad onKey={onKey} disabled={over || phase !== "ask"} minus={difficulty === "hard"} />
    </div>
  );
}
