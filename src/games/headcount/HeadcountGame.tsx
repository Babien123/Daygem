"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { Beside } from "./beside";
import { type Answer, ANSWER_WINDOW_MS, createRounds, currentStreak, type Dot, PANELS, type Panel, ROUNDS, scoreAnswer, totalScore } from "./logic";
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
  useLayoutEffect(() => {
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
      const key = e.key.toLowerCase();
      const i = "1234".indexOf(key) >= 0 ? "1234".indexOf(key) : "abcd".indexOf(key);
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
      <div className={k.duo}>
        <div className={k.fit}>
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
        </div>
        <Beside
          alone
          streak={streak}
          hint={
            <>
              Tap the biggest crowd<span className={k.keys}> · or press A–D</span>
            </>
          }
          result={last && <PointsLine points={last.points} parts={[`${last.base}`, `${last.bonus} speed`]} multiplier={last.multiplier} missText="+0 · combo lost" />}
        />
      </div>
    </div>
  );
}

/** Clothes, face and hair. All of them stand out just as much from the floor. */
const PEOPLE = [
  ["#ffc62e", "#ffdcb8", "#a8431a"],
  ["#54d3ff", "#e8a878", "#5b2a8c"],
  ["#fff3e2", "#ffd2a6", "#e0602a"],
  ["#86ee9e", "#c98252", "#7a1f4a"],
] as const;

/** Someone in the crowd, head and shoulders, as on the cover. Just as big as the dot the round was built from. */
function Person({ dot, i }: { dot: Dot; i: number }) {
  const [shirt, face, hair] = PEOPLE[i % PEOPLE.length]!;
  const { x, y, r } = dot;
  return (
    <g transform={`translate(${x} ${y}) scale(${r})`}>
      <g className={s.person} style={{ animationDelay: `${(i * 9) % 160}ms` }}>
        <ellipse cy="1.02" rx="1.15" ry="0.3" fill="var(--room-lo)" opacity="0.6" />
        <path d="M-1 0.98 V0.72 A1 0.86 0 0 1 1 0.72 V0.98 Q0 1.24 -1 0.98 Z" fill={shirt} />
        <circle cy="-0.42" r="0.6" fill={face} />
        <path d="M-0.62 -0.42 A0.62 0.64 0 0 1 0.62 -0.42 Q0.3 -0.72 -0.1 -0.68 Q-0.45 -0.64 -0.62 -0.42 Z" fill={hair} />
      </g>
    </g>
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
      <span className={s.floor} aria-hidden>
        <svg viewBox="0 0 100 100" className={s.crowd}>
          {panel.dots.map((d, i) => (
            <Person key={i} dot={d} i={i} />
          ))}
        </svg>
        <span className={s.curtain} data-side="left" />
        <span className={s.curtain} data-side="right" />
        <b className={s.letter}>{label}</b>
      </span>
      <span className={s.label} aria-hidden>
        {label}
      </span>
      {revealed && (
        <b className={s.count} aria-hidden>
          {panel.count}
        </b>
      )}
      {state === "wrong" && (
        <span className={s.cross} aria-hidden>
          ✕
        </span>
      )}
      {revealed && isAnswer && won && <Spark tone="great" sparks={16} spread={110} />}
    </button>
  );
}
