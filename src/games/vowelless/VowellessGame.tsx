"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, LATE_PICK_MS, PICK_MS, ROUNDS, scoreAnswer, SOLVE_MS } from "./logic";
import s from "./Vowelless.module.css";

type Phase = "solve" | "pick" | "reveal";
const VOWEL = /[AEIOU]/;

export function VowellessGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("solve");
  const [solveMs, setSolveMs] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;

  const buzz = useCallback(() => {
    if (phase !== "solve") return;
    setSolveMs(performance.now() - shownAt.current);
    setPhase("pick");
    sfx.pop();
  }, [phase]);

  const pick = useCallback(
    (o: string | null) => {
      if (phase !== "pick") return;
      const a = scoreAnswer(r, o, solveMs, streakOf(answersRef.current, (x) => x.right));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
    },
    [phase, r, solveMs],
  );

  // Timers call the latest handlers through refs (a stale closure would see the old phase).
  const lateRef = useRef(() => {});
  lateRef.current = () => {
    if (phase !== "solve") return;
    setSolveMs(null);
    setPhase("pick");
    sfx.whoosh();
  };
  const pickRef = useRef(pick);
  pickRef.current = pick;
  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => lateRef.current(), SOLVE_MS);
    return () => window.clearTimeout(id);
  }, [index]);
  const pickMs = solveMs === null ? LATE_PICK_MS : PICK_MS;
  useEffect(() => {
    if (phase !== "pick") return;
    const id = window.setTimeout(() => pickRef.current(null), pickMs);
    return () => window.clearTimeout(id);
  }, [phase, index, pickMs]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      setPhase("solve");
      setSolveMs(null);
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    if (phase !== "reveal") return;
    const id = window.setTimeout(next, answersRef.current[index]?.right ? 1500 : 2600);
    return () => window.clearTimeout(id);
  }, [phase, next, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (phase === "solve" && (e.key === " " || e.key === "Enter")) return void (e.preventDefault(), buzz());
      const k = Number(e.key);
      if (phase === "pick" && k >= 1 && k <= 4) pick(r.options[k - 1]!);
      if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, buzz, pick, next, r]);

  const a = phase === "reveal" ? answers[index] : undefined;
  let prompt: ReactNode = <span className={s.theme}>{phase === "pick" ? "Which one is it?" : "What is it?"}</span>;
  if (a?.right) prompt = <PointsLine points={a.points} parts={[solveMs === null ? "60 late" : "100 right", ...(a.speed ? [`${a.speed} speed`] : [])]} multiplier={a.multiplier} />;
  else if (a)
    prompt = (
      <span className={s.bad}>
        <MissSound />
        {a.picked ? "Not that one" : "Too slow"}
      </span>
    );

  const timer = phase === "solve" ? { key: `s${index}`, ms: SOLVE_MS } : phase === "pick" ? { key: `p${index}`, ms: pickMs, tone: "accent" as const } : null;

  return (
    <div className={s.game} data-testid="vowelless" data-phase={phase} data-answer={r.answer}>
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={sumPoints(answers)} timer={timer} />

      <div className={s.stage} key={`r${index}`} data-state={a ? (a.right ? "right" : "wrong") : phase}>
        <span className={s.pill}>{r.theme}</span>
        {phase !== "reveal" ? (
          <div className={s.skeleton} aria-label={`Letters: ${r.groups.join(" ")}`} role="img">
            {r.groups.map((g, gi) => (
              <span key={gi} className={s.group}>
                {[...g].map((ch, i) => (
                  <span key={i} className={s.ch} style={{ animationDelay: `${(gi * 3 + i) * 35}ms` }}>
                    {ch}
                  </span>
                ))}
              </span>
            ))}
          </div>
        ) : (
          <div className={s.skeleton} data-reveal>
            {r.answer.split(" ").map((word, wi, words) => {
              const before = words.slice(0, wi).join("").length;
              return (
                <span key={wi} className={s.group}>
                  {[...word].map((ch, i) => (
                    <span key={i} className={s.ch} data-vowel={VOWEL.test(ch) || undefined} style={{ animationDelay: `${(before + i) * 40}ms` }}>
                      {ch}
                    </span>
                  ))}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {phase === "solve" ? (
        <button
          type="button"
          className={s.buzz}
          onPointerDown={(e) => {
            e.preventDefault();
            buzz();
          }}
          onClick={(e) => e.detail === 0 && buzz()}
        >
          <span className={s.gem} aria-hidden />
          Got it!
          <span className={s.sub}>then pick it, fast</span>
        </button>
      ) : (
        <div className={s.options} data-late={solveMs === null || undefined}>
          {r.options.map((o, k) => {
            const state = phase === "pick" ? "idle" : o === r.answer ? "answer" : o === a?.picked ? "picked" : "dim";
            return (
              <button
                key={o}
                type="button"
                className={s.opt}
                data-state={state}
                data-option={o}
                onPointerDown={(e) => {
                  e.preventDefault();
                  pick(o);
                }}
                onClick={(e) => e.detail === 0 && pick(o)}
                disabled={phase !== "pick"}
                style={{ animationDelay: `${k * 40}ms` }}
              >
                <span className={s.key}>{k + 1}</span>
                {o}
              </button>
            );
          })}
        </div>
      )}
      <p className={s.hint}>{phase === "solve" ? "Vowels are gone and the gaps have moved. Space or Enter for Got it." : phase === "pick" ? (solveMs === null ? "Out of think time: pick for 60 points." : "Keys 1–4 pick.") : "\u00a0"}</p>
    </div>
  );
}
