"use client";

import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { ComboMeter } from "@/games/kit/Juice";
import { Burst, NumberPad, type PadKey, SprintClock, SprintEnd, typeKey, useSprint } from "@/games/kit/numbersKit";
import { PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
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
      const max = el.parentElement!.clientWidth * 0.95 - 24;
      const base = Number.parseFloat(getComputedStyle(el).fontSize);
      // Sum the pieces: a centred flex row hides half of its overflow from scrollWidth.
      const need = [...el.children].reduce((w, c) => w + (c as HTMLElement).offsetWidth + Number.parseFloat(getComputedStyle(c).marginLeft) + Number.parseFloat(getComputedStyle(c).marginRight), 0);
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

  const onKey = (key: PadKey) => {
    if (over || phase !== "ask") return;
    if (key === "ok") return submit();
    setTyped((t) => typeKey(t, key, 2));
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
            <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
          ) : (
            "Find x"
          )
        }
        score={sumPoints(answers)}
      />
      <SprintClock left={sprint.left} total={TOTAL} />
      <div className={k.duo}>
        <div className={s.board}>
          <div className={s.slate} data-testid="solve-stage" data-x={e.x} data-phase={phase} data-tier={e.tier} aria-label={asText(e)} role="img">
            <svg className={s.dust} viewBox="0 0 400 260" preserveAspectRatio="none" aria-hidden>
              {[46, 34, 22, 10].map((w) => (
                <path key={w} strokeWidth={w} d="M40 66Q150 30 296 58M90 122Q220 92 356 132M40 200Q140 172 262 208M200 232Q290 214 366 226" />
              ))}
            </svg>
            {!over ? (
              <>
                <span className={s.level} key={`l${e.tier}`}>
                  {["One step", "Two steps", "Brackets & division", "Both sides"][e.tier]}
                </span>
                <div className={`${s.eq} num`} key={`e${index}`} ref={fitRef}>
                  {e.parts.map((p, i) => (
                    <Fragment key={i}>
                      {p && <span className={s.part}>{p}</span>}
                      {i < e.parts.length - 1 && shown !== "" && /\d$/.test(p) && <span className={s.dot}>·</span>}
                      {i < e.parts.length - 1 && (
                        <span className={s.x} data-empty={typed === "" || undefined} data-state={phase === "ask" ? undefined : phase}>
                          <span key={shown} className={s.typed}>
                            {shown || "x"}
                          </span>
                          {phase !== "ask" && (
                            <svg className={s.mark} viewBox="0 0 110 80" preserveAspectRatio="none" aria-hidden>
                              <path pathLength={1} d={phase === "right" ? "M97 20C84 -4 26 -6 13 30C2 68 78 88 99 52C107 36 98 14 74 9" : "M6 52C30 34 74 58 104 26"} />
                            </svg>
                          )}
                        </span>
                      )}
                    </Fragment>
                  ))}
                </div>
                <div className={s.caption} key={phase} data-phase={phase}>
                  {phase === "right" ? (
                    <>{e.check} ✓</>
                  ) : phase === "wrong" ? (
                    <>
                      x = <b>{String(e.x).replace("-", "−")}</b>
                    </>
                  ) : (
                    "Type x and press ✓"
                  )}
                </div>
                <Burst k={burst} big={e.tier >= 2} color="#ffc845" />
              </>
            ) : (
              <SprintEnd facts={[[right, "solved"], [answers.length - right, "missed", answers.length > right ? "bad" : "good"]]} />
            )}
          </div>
          <svg className={s.chalks} viewBox="0 0 150 20" aria-hidden>
            <rect x="2" y="6" width="54" height="13" rx="5" fill="#cfd8c6" />
            <rect x="2" y="4" width="54" height="11" rx="5" fill="#fff" />
            <rect x="66" y="6" width="42" height="13" rx="5" fill="#c77a10" />
            <rect x="66" y="4" width="42" height="11" rx="5" fill="#ffc93f" />
            <rect x="118" y="6" width="28" height="13" rx="5" fill="#b02a5e" />
            <rect x="118" y="4" width="28" height="11" rx="5" fill="#ff85b0" />
          </svg>
        </div>
        <div className={s.side}>
          <NumberPad onKey={onKey} disabled={over || phase === "wrong"} rest={phase === "right"} minus={difficulty === "hard"} />
          <p className={`${k.hint} ${s.hint}`}>
            <span className={k.keys}>Type with your number keys, Enter sends.</span>
          </p>
        </div>
      </div>
    </div>
  );
}
