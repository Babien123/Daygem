"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, ANSWER_WINDOW_MS, createRounds, currentStreak, PANELS, type Panel, ROUNDS, scoreAnswer, totalScore } from "./logic";
import { GameHud } from "@/games/kit/GameHud";
import { ComboMeter, Spark } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier } from "@/games/kit/scoring";
import s from "./Headcount.module.css";

type Phase = "show" | "hidden" | "reveal";
const REVEAL_MS = 1300;
const LABELS = ["A", "B", "C", "D"];

export function HeadcountGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("show");
  const phaseRef = useRef<Phase>("show");
  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };
  const [pick, setPick] = useState<number | null>(null);
  const [outcomes, setOutcomes] = useState<Answer[]>([]);
  const outcomesRef = useRef<Answer[]>([]);
  const roundStart = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);

  const round = rounds[index]!;

  const answer = useCallback(
    (choice: number | null) => {
      if (phaseRef.current === "reveal") return;
      const outcome = scoreAnswer(round, choice, performance.now() - roundStart.current, currentStreak(outcomesRef.current));
      outcomesRef.current = [...outcomesRef.current, outcome];
      setPick(choice);
      setOutcomes(outcomesRef.current);
      go("reveal");
    },
    [round],
  );

  // Round timeline: show → hidden → (timeout) reveal.
  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    roundStart.current = performance.now();
    go("show");
    setPick(null);
    const hide = window.setTimeout(() => {
      if (phaseRef.current === "show") go("hidden");
    }, round.showMs);
    const timeout = window.setTimeout(() => answer(null), round.showMs + ANSWER_WINDOW_MS);
    return () => {
      window.clearTimeout(hide);
      window.clearTimeout(timeout);
    };
  }, [index, round, answer]);

  // Advance after reveal, or finish.
  useEffect(() => {
    if (phase !== "reveal") return;
    const id = window.setTimeout(() => {
      if (index + 1 < ROUNDS) setIndex(index + 1);
      else if (!finished.current) {
        finished.current = true;
        const rounds: RoundOutcome[] = outcomes.map(({ quality, points }) => ({ quality, points }));
        onFinish({ perfect: outcomes.every((o) => o.correct), score: totalScore(outcomes), rounds, durationMs: Math.round(performance.now() - gameStart.current) });
      }
    }, REVEAL_MS);
    return () => window.clearTimeout(id);
  }, [phase, index, outcomes, onFinish]);

  // Keyboard: 1–4 or A–D.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const i = "1234".indexOf(k) >= 0 ? "1234".indexOf(k) : "abcd".indexOf(k);
      if (i >= 0 && i < PANELS) answer(i);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answer]);

  const running = totalScore(outcomes);
  const last = phase === "reveal" ? outcomes[outcomes.length - 1] : undefined;
  const streak = currentStreak(outcomes);

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={phase === "reveal" ? (last?.correct ? "Correct" : pick === null ? "Out of time" : "Not quite") : "Which has the most?"}
        score={running}
        timer={
          phase === "reveal"
            ? null
            : { key: `${index}-${phase}`, ms: phase === "show" ? round.showMs : ANSWER_WINDOW_MS, tone: phase === "hidden" ? "accent" : "neutral" }
        }
      />
      <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />

      <div className={s.grid}>
        {round.panels.map((panel, i) => (
          <PanelButton
            key={`${index}-${i}`}
            panel={panel}
            label={LABELS[i]!}
            phase={phase}
            isAnswer={i === round.answer}
            isPick={i === pick}
            won={!!last?.correct}
            onPick={() => answer(i)}
          />
        ))}
      </div>

      <div className={s.footer} aria-live="polite">
        {last ? (
          <PointsLine points={last.points} parts={[`${last.base}`, `${last.bonus} speed`]} multiplier={last.multiplier} missText="+0 · combo lost" />
        ) : streak >= 2 ? (
          <span className={s.combo}>Combo × {Math.min(1.5, 1 + streak * 0.1).toFixed(1)}</span>
        ) : (
          <span className={s.hint}>Tap a panel · or press 1–4</span>
        )}
      </div>
    </div>
  );
}

function PanelButton({
  panel,
  label,
  phase,
  isAnswer,
  isPick,
  won,
  onPick,
}: {
  panel: Panel;
  label: string;
  phase: Phase;
  isAnswer: boolean;
  isPick: boolean;
  won: boolean;
  onPick: () => void;
}) {
  const revealed = phase === "reveal";
  const state = revealed ? (isAnswer ? "answer" : isPick ? "wrong" : "other") : undefined;
  return (
    <button
      type="button"
      className={s.panel}
      data-phase={phase}
      data-state={state}
      onClick={onPick}
      disabled={revealed}
      aria-label={`Panel ${label}${revealed ? `, ${panel.count} dots` : ""}`}
    >
      <svg viewBox="0 0 100 100" className={s.dots} aria-hidden key={`${panel.dots[0]?.x}:${panel.dots[0]?.y}`}>
        {panel.dots.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r} data-tone={i % 3} style={{ animationDelay: `${(i * 9) % 160}ms` }} />
        ))}
      </svg>
      <span className={s.veil} aria-hidden />
      <span className={s.label} aria-hidden>
        {label}
      </span>
      {revealed && (
        <span className={`${s.count} num`} aria-hidden>
          {panel.count}
        </span>
      )}
      {revealed && isAnswer && won && <Spark tone="good" sparks={14} spread={80} />}
    </button>
  );
}
