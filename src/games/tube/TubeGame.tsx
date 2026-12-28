"use client";

import { type CSSProperties, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import beside from "@/games/headcount/beside.module.css";
import { focusNoScroll, GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import k from "@/games/kit/Stage.module.css";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import { BigTitle, Toy } from "@/games/pairs/toys";
import toys from "@/games/pairs/toys.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, CLEAN_BONUS, COUNT_OPTIONS, createTubes, GEM_BY_ID, type GemId, QUESTIONS, scoreAnswer } from "./logic";
import s from "./Tube.module.css";

type Phase = "intro" | "play" | "settle" | "ask" | "feedback" | "reveal";

/** Threads of light falling behind the tube: how far across, and when each one starts. */
const STREAKS = [[4, -1], [13, -3.4], [22, -0.2], [30, -4.6], [38, -2.1], [61, -3], [70, -0.9], [78, -4.1], [87, -2.5], [96, -1.6]] as const;

const Gem = ({ id, className }: { id: GemId; className?: string }) => <Toy shape={GEM_BY_ID[id].shape} colour={id} className={className} />;

/*
 * The tube is drawn in layers with the gem between them: the far side of the mouth, the gem, and the metal in front.
 * All of them share one sheet, 40 wide and 100 high.
 */
const SHEET = "-20 0 40 100";
const LIP = ["#fff", "url(#tube-lip)"];
function TubeBack() {
  return (
    <svg viewBox={SHEET} className={s.layer} aria-hidden>
      <defs>
        <linearGradient id="tube-glass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8fd0ff" stopOpacity="0.95" />
          <stop offset="0.17" stopColor="#8fd0ff" stopOpacity="0.12" />
          <stop offset="0.8" stopColor="#8fd0ff" stopOpacity="0.05" />
          <stop offset="1" stopColor="#8fd0ff" stopOpacity="0.8" />
        </linearGradient>
        <linearGradient id="tube-lip" x1="0" y1="0" x2="1" y2="0">
          {/* Shade over a white lip: phones that force dark pages turn the light part of a gradient black. */}
          <stop offset="0" stopColor="#4d8dff" />
          <stop offset="0.28" stopColor="#4d8dff" stopOpacity="0" />
          <stop offset="0.55" stopColor="#7db9ff" />
          <stop offset="1" stopColor="#2f63e0" />
        </linearGradient>
      </defs>
      <ellipse cx="0" cy="95.6" rx="17" ry="3.2" fill="var(--room-lo)" opacity="0.6" />
      <path d="M-13.5 93.6 V95 A13.5 2.7 0 0 0 13.5 95 V93.6 Z" fill="var(--hero-lo)" />
      <ellipse cx="0" cy="93.4" rx="13.5" ry="2.7" fill="var(--hero-b)" stroke="#8cc0ff" strokeWidth="0.45" />
      <path d="M-9.5 29 V90 A9.5 3 0 0 0 9.5 90 V29 Z" fill="var(--hero-lo)" opacity="0.72" />
      <ellipse cx="0" cy="29" rx="10.4" ry="3" fill="var(--hero-lo)" />
      {LIP.map((paint) => <path key={paint} d="M-10.8 29 A10.8 3.2 0 0 1 10.8 29" fill="none" stroke={paint} strokeWidth="1.7" strokeLinecap="round" />)}
    </svg>
  );
}
function TubeMetal() {
  return (
    <svg viewBox={SHEET} className={s.layer} aria-hidden>
      <defs>
        <linearGradient id="tube-metal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1a3fb4" />
          <stop offset="0.16" stopColor="#3a7cff" />
          <stop offset="0.32" stopColor="#a9d4ff" />
          <stop offset="0.46" stopColor="#4c90ff" />
          <stop offset="0.78" stopColor="#1f55dd" />
          <stop offset="1" stopColor="#12308f" />
        </linearGradient>
      </defs>
      <path d="M-9.5 29 A9.5 2.7 0 0 0 9.5 29 V90 A9.5 3 0 0 1 -9.5 90 Z" fill="url(#tube-metal)" />
      {[40, 54, 68, 82].map((y) => (
        <path key={y} d={`M-9.5 ${y} A9.5 2.7 0 0 0 9.5 ${y}`} fill="none" stroke="#dcecff" strokeWidth="0.4" strokeDasharray="1.1 1.1" opacity="0.65" />
      ))}
      <path d="M-5.6 35 V86" stroke="#fff" strokeWidth="1.1" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
}
function TubeFront({ open }: { open: boolean }) {
  return (
    <svg viewBox={SHEET} className={s.layer} aria-hidden>
      {open && <path d="M-9.5 29 A9.5 2.7 0 0 0 9.5 29 V90 A9.5 3 0 0 1 -9.5 90 Z" fill="url(#tube-glass)" stroke="#a9d8ff" strokeWidth="0.5" />}
      {open && <path d="M-6.6 35 V86" stroke="#fff" strokeWidth="1.1" strokeLinecap="round" opacity="0.75" />}
      {LIP.map((paint) => <path key={paint} d="M-10.8 29 A10.8 3.2 0 0 0 10.8 29" fill="none" stroke={paint} strokeWidth="2.1" strokeLinecap="round" />)}
    </svg>
  );
}
function Lid() {
  return (
    <svg viewBox={SHEET} className={s.lid} aria-hidden>
      <defs>
        <linearGradient id="tube-lid" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c86a05" />
          <stop offset="0.3" stopColor="#ffca45" />
          <stop offset="0.6" stopColor="#ffb01f" />
          <stop offset="1" stopColor="#b35603" />
        </linearGradient>
      </defs>
      <path d="M-12 26.2 V29.6 A12 3.5 0 0 0 12 29.6 V26.2 Z" fill="url(#tube-lid)" />
      <ellipse cx="0" cy="26.2" rx="12" ry="3.4" fill="#ffc23a" stroke="#ffe9a6" strokeWidth="0.5" />
      <path d="M-3.4 22.4 V26 A3.4 1 0 0 0 3.4 26 V22.4 Z" fill="url(#tube-lid)" />
      <ellipse cx="0" cy="22.4" rx="3.4" ry="1.1" fill="#ffd866" stroke="#ffefbe" strokeWidth="0.4" />
    </svg>
  );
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
          burst({ x: 50, y: 60, tone: "great", sparks: 18, spread: 150 });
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
      if (a.right) burst({ x: 50, y: 60, tone: a.multiplier >= 1.3 ? "great" : "good", sparks: 10 });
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

  const clean = tubeAnswers.length === QUESTIONS && tubeAnswers.every((a) => a.right);
  const drops = tube.steps.filter((x) => x.kind === "drop").length;
  const lifts = tube.steps.length - drops;

  let prompt: ReactNode = "Keep track of the stack";
  if (phase === "intro") prompt = `Tube ${ti + 1}`;
  else if (phase === "settle") prompt = "Sealed";
  else if (asking) prompt = `Question ${qi + 1} of ${QUESTIONS}`;
  else if (revealed) prompt = clean ? <span className={s.won}>Clean tube +{CLEAN_BONUS}</span> : "Here is what was inside";

  // For the opened tube: which gem each question was about, and how it went.
  const marks = tube.questions.map((qq, n) => ({ slot: qq.slot, n: n + 1, right: tubeAnswers[n]?.right ?? false }));

  return (
    <div className={s.game} ref={rootRef} data-testid="tube" data-phase={phase} data-tube={ti} data-answer={asking ? String(q.answer) : undefined} data-qtype={asking ? q.answerType : undefined}>
      <GameHud round={ti + 1} rounds={tubes.length} label="Tube" prompt={prompt} score={score} timer={phase === "play" ? { key: `t${ti}`, ms: tube.steps.length * tube.stepMs, tone: "accent" } : null} />
      <div className={k.duo}>
        <div className={s.scene}>
          <div className={s.rain} aria-hidden>
            {STREAKS.map(([x, wait], i) => (
              <span key={i} style={{ left: `${x}%`, "--wait": `${wait}s` } as CSSProperties} />
            ))}
          </div>
          <div className={s.rig} data-phase={phase} style={{ "--ms": `${tube.stepMs}ms` } as CSSProperties}>
            {/* The key makes the tube bump each time something goes in or comes out. */}
            <div className={s.bump} key={st ? `${ti}-${step}` : "still"} data-kind={st?.kind}>
              <TubeBack />
              {st && (
                <div className={s.flyer} data-kind={st.kind} data-testid="tube-step" data-gem={st.gem}>
                  <svg viewBox="-50 -50 100 100" className={s.rays} aria-hidden>
                    {[-62, -34, 34, 62, 118, 146, -118, -146].map((a) => (
                      <path key={a} d="M0 -40 V-47" transform={`rotate(${a})`} />
                    ))}
                  </svg>
                  <Gem id={st.gem} className={s.flyGem} />
                </div>
              )}
              <div className={s.contents} aria-hidden={!revealed}>
                {revealed &&
                  tube.stack.map((g, i) => (
                    <div key={i} className={s.slot} style={{ "--d": `${(tube.stack.length - i) * 55 + 180}ms` } as CSSProperties}>
                      <Gem id={g} className={s.gem} />
                      {marks
                        .filter((m) => m.slot === i)
                        .map((m) => (
                          <span key={m.n} className={s.qmark} data-tone={m.right ? "good" : "bad"} data-side={m.n % 2 === 0 ? "left" : "right"}>
                            Q{m.n}
                          </span>
                        ))}
                    </div>
                  ))}
              </div>
              <div className={s.sleeve} data-open={revealed || undefined}>
                <TubeMetal />
                {asking && <span className={s.what}>?</span>}
              </div>
              <TubeFront open={revealed} />
            </div>
            <Lid />
            {st && (
              <span className={s.tag} data-kind={st.kind} key={`t${ti}-${step}`}>
                <svg viewBox="0 0 24 24" aria-hidden>
                  <path d={st.kind === "drop" ? "M12 4 V19 M5 12.5 L12 19.5 L19 12.5" : "M12 20 V5 M5 11.5 L12 4.5 L19 11.5"} />
                </svg>
                {st.kind === "drop" ? "In" : "Out"}
              </span>
            )}
          </div>
          {phase === "intro" && (
            <BigTitle key={`i${ti}`} ms={1200} sub={lifts ? `${lifts} lifted back out` : "Watch them drop in"}>
              {drops} gems
            </BigTitle>
          )}
          <Bursts bursts={bursts} />
        </div>

        <div className={`${s.side} ${asking ? beside.roomy : beside.large}`}>
          {asking ? (
            <>
              <p className={s.question} key={`q${ti}-${qi}`}>
                {q.ref && (
                  <span className={`${toys.cream} ${s.ref}`}>
                    <Gem id={q.ref} className={s.chipGem} />
                  </span>
                )}
                <span>{q.text}</span>
              </p>
              <div className={s.options} data-count={q.answerType === "number" || undefined} data-n={options.length} style={{ "--n": options.length } as CSSProperties}>
                {options.map((o, n) => {
                  const state = phase === "feedback" ? (o === q.answer ? "answer" : o === last?.given ? "picked" : "dim") : "idle";
                  return (
                    <button
                      key={`${qi}-${o}`}
                      type="button"
                      className={`${k.tile} ${s.option}`}
                      data-state={state}
                      data-tone={state === "answer" ? "good" : state === "picked" ? "bad" : undefined}
                      data-on={state === "answer" || undefined}
                      data-dim={state === "dim" || undefined}
                      data-testid="tube-option"
                      data-value={String(o)}
                      disabled={phase !== "ask"}
                      onClick={() => answer(o)}
                      aria-label={typeof o === "number" ? String(o) : o}
                      style={{ "--d": `${n * 40}ms` } as CSSProperties}
                    >
                      {typeof o === "number" ? (
                        <span className={s.count}>{o}</span>
                      ) : (
                        <>
                          <span className={`${toys.cream} ${s.chip}`}>
                            <Gem id={o} className={s.chipGem} />
                          </span>
                          <span className={s.optLabel}>{o}</span>
                          <span className={`${k.keycap} ${s.key}`}>{n + 1}</span>
                        </>
                      )}
                      {state === "picked" && <span className={s.cross}>✕</span>}
                    </button>
                  );
                })}
              </div>
              <div className={k.foot}>{phase === "feedback" && last && (last.right ? <PointsLine points={last.points} parts={["100 right"]} multiplier={last.multiplier} /> : <Miss>Not quite</Miss>)}</div>
            </>
          ) : revealed ? (
            <>
              <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
              <button type="button" className={`${k.next} ${s.next}`} onClick={next} ref={focusNoScroll} data-testid="tube-next">
                {ti + 1 < tubes.length ? "Next tube" : "See results"} →
              </button>
            </>
          ) : (
            <p className={`${k.hint} ${beside.hint} ${s.tip}`}>{phase === "play" || phase === "intro" ? "You only see a gem as it goes in or comes out." : "Two questions about what is inside."}</p>
          )}
        </div>
      </div>
    </div>
  );
}
