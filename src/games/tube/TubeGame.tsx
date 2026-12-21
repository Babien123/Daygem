"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { Glyph } from "@/games/kit/memory-glyphs";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import k from "@/games/kit/Stage.module.css";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, CLEAN_BONUS, COUNT_OPTIONS, createTubes, GEM_BY_ID, type GemId, QUESTIONS, scoreAnswer } from "./logic";
import s from "./Tube.module.css";

type Phase = "intro" | "play" | "settle" | "ask" | "feedback" | "reveal";

export function Gem({ id, size }: { id: GemId; size: number }) {
  const g = GEM_BY_ID[id];
  return <Glyph shape={g.shape} colour={g.hex} size={size} />;
}

export function TubeGame({ seed, onFinish }: GameViewProps) {
  const tubes = useMemo(() => createTubes(seed), [seed]);
  const [ti, setTi] = useState(0);
  const [phase, setPhase] = useState<Phase>("intro");
  const [step, setStep] = useState(0);
  const [qi, setQi] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [bonus, setBonus] = useState(0);
  const answersRef = useRef<Answer[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const [bursts, burst] = useBursts(6);
  const tube = tubes[ti]!;
  const q = tube.questions[qi]!;
  const tubeAnswers = answers.slice(ti * QUESTIONS, ti * QUESTIONS + QUESTIONS);
  const last = answers[answers.length - 1];

  useEffect(() => {
    gameStart.current = performance.now();
  }, []);

  // Timed parts: the tube card, each drop or lift, a short pause before the questions, feedback.
  useEffect(() => {
    let ms = 0;
    let go = () => {};
    if (phase === "intro") {
      ms = 1200;
      go = () => {
        setStep(0);
        setPhase("play");
      };
    } else if (phase === "play") {
      ms = tube.stepMs;
      go = () => {
        if (step + 1 < tube.steps.length) setStep(step + 1);
        else setPhase("settle");
      };
    } else if (phase === "settle") {
      ms = 500;
      go = () => {
        setQi(0);
        setPhase("ask");
      };
    } else if (phase === "feedback") {
      ms = last?.right ? 800 : 1500;
      go = () => {
        if (qi + 1 < QUESTIONS) {
          setQi(qi + 1);
          setPhase("ask");
          return;
        }
        const clean = answersRef.current.slice(ti * QUESTIONS).every((a) => a.right);
        if (clean) {
          setBonus((b) => b + CLEAN_BONUS);
          sfx.solved();
          burst({ x: 50, y: 40, tone: "great", label: `Clean tube +${CLEAN_BONUS}`, sparks: 14, spread: 80 });
        }
        setPhase("reveal");
      };
    } else return;
    const id = window.setTimeout(go, ms);
    return () => window.clearTimeout(id);
  }, [phase, step, qi, ti, tube, last, burst]);

  // Sound for each step as it happens.
  useEffect(() => {
    if (phase !== "play") return;
    const st = tube.steps[step]!;
    const id = window.setTimeout(() => (st.kind === "drop" ? sfx.place() : sfx.pop()), st.kind === "drop" ? tube.stepMs * 0.62 : 80);
    return () => window.clearTimeout(id);
  }, [phase, step, tube]);

  const answer = useCallback(
    (given: GemId | number) => {
      if (phase !== "ask") return;
      const a = scoreAnswer(q, given, streakOf(answersRef.current, (x) => x.right));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      if (a.right) burst({ x: 50, y: 50, tone: a.multiplier >= 1.3 ? "great" : "good", sparks: 10 });
      setPhase("feedback");
    },
    [phase, q, burst],
  );

  const next = useCallback(() => {
    if (ti + 1 < tubes.length) {
      setTi(ti + 1);
      setQi(0);
      setStep(0);
      setPhase("intro");
      scrollGameIntoView(rootRef.current);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({
      score: sumPoints(all) + bonus,
      rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
      durationMs: Math.round(performance.now() - gameStart.current),
      perfect: all.every((a) => a.right),
    });
  }, [ti, tubes.length, bonus, onFinish]);

  const options: (GemId | number)[] = q.answerType === "colour" ? tube.colours : [...COUNT_OPTIONS];
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase !== "ask") return;
      const n = Number(e.key);
      if (q.answerType === "number" && n >= 0 && n <= 4 && e.key !== " ") answer(n);
      else if (q.answerType === "colour" && n >= 1 && n <= options.length) answer(options[n - 1]!);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, q, options, answer]);

  const score = sumPoints(answers) + bonus;
  const streak = streakOf(answers, (x) => x.right);
  const asking = phase === "ask" || phase === "feedback";
  const st = phase === "play" ? tube.steps[step]! : null;
  const revealed = phase === "reveal";

  let prompt: ReactNode = "Keep track of the stack";
  if (phase === "intro") prompt = `${tube.steps.filter((x) => x.kind === "drop").length} gems in${tube.steps.some((x) => x.kind === "lift") ? ", some come out" : ""}`;
  else if (phase === "settle") prompt = "Sealed";
  else if (phase === "ask") prompt = `Question ${qi + 1} of ${QUESTIONS}`;
  else if (phase === "feedback" && last)
    prompt = last.right ? (
      <PointsLine points={last.points} parts={[`${100} right`]} multiplier={last.multiplier} />
    ) : (
      <span className={s.bad}>
        <MissSound />
        Not quite
      </span>
    );
  else if (revealed) prompt = tubeAnswers.every((a) => a.right) ? <span className={s.good}>Clean tube +{CLEAN_BONUS}</span> : "Here is what was inside";

  // Visible stack for the reveal, and which slots the questions pointed at.
  const marks = new Map<number, { n: number; right: boolean }>();
  tube.questions.forEach((qq, n) => {
    if (qq.slot >= 0) marks.set(qq.slot, { n: n + 1, right: tubeAnswers[n]?.right ?? false });
  });

  return (
    <div className={s.game} ref={rootRef} data-testid="tube" data-phase={phase} data-tube={ti} data-answer={asking ? String(q.answer) : undefined} data-qtype={asking ? q.answerType : undefined}>
      <GameHud round={ti + 1} rounds={tubes.length} label="Tube" prompt={prompt} score={score} timer={phase === "play" ? { key: `t${ti}`, ms: tube.steps.length * tube.stepMs, tone: "accent" } : null} />
      <div className={`${k.stage} ${s.stage}`}>
        {phase === "intro" ? (
          <div className={s.card} key={`i${ti}`}>
            <span className={s.eyebrow}>Tube {ti + 1}</span>
            <span className={s.big}>{tube.steps.filter((x) => x.kind === "drop").length} gems</span>
            <span className={s.sub}>{tube.steps.some((x) => x.kind === "lift") ? `${tube.steps.filter((x) => x.kind === "lift").length} lifted back out` : "Watch them drop in"}</span>
          </div>
        ) : (
          <div className={s.rig}>
            <div className={s.mouth}>
              {st && (
                <div key={`${ti}-${step}`} className={s.flyer} data-kind={st.kind} style={{ animationDuration: `${tube.stepMs}ms` }} data-testid="tube-step" data-gem={st.gem}>
                  <Gem id={st.gem} size={46} />
                  <span className={s.tag}>{st.kind === "drop" ? "In" : "Out"}</span>
                </div>
              )}
            </div>
            <div className={s.tube}>
              <div className={s.contents} aria-hidden={!revealed}>
                {revealed &&
                  tube.stack.map((g, i) => {
                    const m = marks.get(i);
                    return (
                      <div key={i} className={s.slot} style={{ animationDelay: `${(tube.stack.length - i) * 40}ms` }} data-mark={m ? (m.right ? "right" : "wrong") : undefined}>
                        <Gem id={g} size={24} />
                        {m && <span className={s.qmark}>Q{m.n}</span>}
                      </div>
                    );
                  })}
              </div>
              <div className={s.sleeve} data-open={revealed || undefined}>
                <span className={s.rim} />
                <span className={s.shine} />
              </div>
            </div>
            <div className={s.base} />
          </div>
        )}
        <Bursts bursts={bursts} />
      </div>

      <div className={s.panel}>
        {asking ? (
          <>
            <p className={s.question} key={`q${ti}-${qi}`}>
              {q.ref && <Gem id={q.ref} size={22} />}
              <span>{q.text}</span>
            </p>
            <div className={s.options} data-count={q.answerType === "number" || undefined} data-n={options.length}>
              {options.map((o, n) => {
                const fb = phase === "feedback";
                const state = fb ? (o === q.answer ? "answer" : o === last?.given ? "picked" : "dim") : "idle";
                return (
                  <button
                    key={String(o)}
                    type="button"
                    className={`${k.option} ${s.option}`}
                    data-state={state}
                    data-testid="tube-option"
                    data-value={String(o)}
                    disabled={fb}
                    onClick={() => answer(o)}
                    aria-label={typeof o === "number" ? String(o) : o}
                  >
                    {typeof o === "number" ? <span className={`${s.count} num`}>{o}</span> : <Gem id={o} size={30} />}
                    {typeof o !== "number" && <span className={s.optLabel}>{o}</span>}
                    <span className={`${k.keycap} ${s.keycap}`}>{typeof o === "number" ? o : n + 1}</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : revealed ? (
          <div className={s.after}>
            <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
            <button type="button" className={k.next} onClick={next} ref={focusNoScroll} data-testid="tube-next">
              {ti + 1 < tubes.length ? "Next tube" : "See results"} →
            </button>
          </div>
        ) : (
          <p className={s.hint}>{phase === "play" ? "You only see a gem as it goes in or comes out." : "Two questions about what is inside."}</p>
        )}
      </div>
    </div>
  );
}
