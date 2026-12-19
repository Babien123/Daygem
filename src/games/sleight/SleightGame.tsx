"use client";

import { Spark } from "@/games/kit/Juice";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { ANSWER_MS, type Answer, createRounds, ROUNDS, scoreAnswer, STEP_PAUSE_MS } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Sleight.module.css";

type Phase = "show" | "cover" | "shuffle" | "pick" | "reveal";
const FLIP_MS = 420;
const REVEAL_MS = 1700;

export function SleightGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("show");
  const phaseRef = useRef<Phase>("show");
  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };
  // slotOf[tileId] = where that tile currently sits. Tile `round.start` holds the gem.
  const [slotOf, setSlotOf] = useState<number[]>([]);
  const [arcs, setArcs] = useState<Record<number, number>>({}); // tileId → signed slot distance of the current move
  const [stepNo, setStepNo] = useState(0);
  const [pickSlot, setPickSlot] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const pickStart = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);

  const round = rounds[index]!;

  const answer = useCallback(
    (slot: number | null) => {
      if (phaseRef.current !== "pick") return;
      const a = scoreAnswer(round, slot, performance.now() - pickStart.current, streakOf(answersRef.current, (x) => x.correct));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPickSlot(slot);
      go("reveal");
    },
    [round],
  );

  // Round timeline: show → cover → shuffle (step by step) → pick → (timeout) reveal.
  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    const slots = Array.from({ length: round.tiles }, (_, i) => i);
    setSlotOf(slots);
    setArcs({});
    setStepNo(0);
    setPickSlot(null);
    go("show");
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));

    at(round.showMs, () => {
      go("cover");
      sfx.flip();
    });
    const t0 = round.showMs + FLIP_MS + 250;
    at(t0 - 1, () => go("shuffle"));
    let current = slots.slice();
    round.steps.forEach((step, k) => {
      at(t0 + k * (round.swapMs + STEP_PAUSE_MS), () => {
        const next = current.slice();
        const moves: Record<number, number> = {};
        for (const [a, b] of step) {
          const ta = current.indexOf(a);
          const tb = current.indexOf(b);
          next[ta] = b;
          next[tb] = a;
          moves[ta] = b - a;
          moves[tb] = a - b;
        }
        current = next;
        setSlotOf(next);
        setArcs(moves);
        setStepNo(k + 1);
        sfx.whoosh();
      });
    });
    const end = t0 + round.steps.length * (round.swapMs + STEP_PAUSE_MS);
    at(end, () => {
      setArcs({});
      pickStart.current = performance.now();
      go("pick");
    });
    at(end + ANSWER_MS, () => answer(null));
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [index, round, answer]);

  useEffect(() => {
    if (phase !== "reveal") return;
    const id = window.setTimeout(() => {
      if (index + 1 < ROUNDS) setIndex(index + 1);
      else if (!finished.current) {
        finished.current = true;
        const all = answersRef.current;
        onFinish({ perfect: all.every((a) => a.correct),
          score: sumPoints(all),
          rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
          durationMs: Math.round(performance.now() - gameStart.current),
        });
      }
    }, REVEAL_MS);
    return () => window.clearTimeout(id);
  }, [phase, index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const i = "123456".indexOf(e.key);
      if (i >= 0 && i < round.tiles) answer(i);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [round, answer]);

  const score = sumPoints(answers);
  const last = phase === "reveal" ? answers[answers.length - 1] : undefined;
  const streak = streakOf(answers, (a) => a.correct);
  const faceUp = phase === "show" || phase === "reveal";

  const prompt =
    phase === "show"
      ? "Watch the gem"
      : phase === "cover" || phase === "shuffle"
        ? "Keep your eye on it"
        : phase === "pick"
          ? "Where is it?"
          : last?.correct
            ? "Found it"
            : pickSlot === null
              ? "Out of time"
              : "Not there";

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={prompt}
        score={score}
        timer={phase === "pick" ? { key: `p${index}`, ms: ANSWER_MS, tone: "accent" } : null}
      />

      <div className={s.stage}>
        <div
          className={s.row}
          data-phase={phase}
          style={{ "--n": round.tiles, "--swap": `${round.swapMs}ms` } as CSSProperties}
          key={`row${index}`}
        >
          {slotOf.map((slot, id) => {
            const hasGem = id === round.start;
            const move = arcs[id] ?? 0;
            const state = phase === "reveal" ? (hasGem ? "gem" : slot === pickSlot ? "wrong" : "other") : undefined;
            return (
              <button
                key={id}
                type="button"
                className={s.tile}
                style={{ "--slot": slot } as CSSProperties}
                onClick={() => answer(slot)}
                disabled={phase !== "pick"}
                data-state={state}
                data-picked={phase === "reveal" && slot === pickSlot}
                aria-label={`Tile ${slot + 1}`}
              >
            {state === "gem" && last?.correct && <Spark tone="good" sparks={12} spread={60} />}
                <span
                  key={move ? `m${stepNo}` : "still"}
                  className={s.arc}
                  data-dir={move > 0 ? "up" : move < 0 ? "down" : undefined}
                  style={{ "--dist": Math.abs(move) } as CSSProperties}
                >
                  <span className={s.flip} data-up={faceUp}>
                    <span className={s.front}>{hasGem && <Gem />}</span>
                    <span className={s.back} />
                  </span>
                </span>
                <span className={s.key} aria-hidden>
                  {slot + 1}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className={s.footer} aria-live="polite">
        {last ? (
          <PointsLine points={last.points} parts={[`${last.base}`, `${last.bonus} speed`]} multiplier={last.multiplier} missText={pickSlot === null ? "+0 · no answer" : "+0 · combo lost"} />
        ) : phase === "pick" ? (
          <span className={s.hint}>Tap the tile with the gem · or press 1–{round.tiles}</span>
        ) : streak >= 2 ? (
          <span className={s.combo}>Combo × {comboMultiplier(streak).toFixed(1)}</span>
        ) : (
          <span className={s.hint}>
            {round.steps.length} moves{round.steps.some((st) => st.length > 1) ? ", some at the same time" : ""}
          </span>
        )}
      </div>
    </div>
  );
}

function Gem() {
  return (
    <svg viewBox="0 0 40 40" className={s.gem} aria-hidden>
      <defs>
        <radialGradient id="sleight-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#a597ff" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#a597ff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="20" cy="21" r="19" fill="url(#sleight-glow)" />
      <path d="M20 8 L31 17 L20 33 L9 17 Z" fill="#8b7cf6" />
      <path d="M20 8 L31 17 L20 19 Z" fill="#b8adff" />
      <path d="M20 8 L9 17 L20 19 Z" fill="#a597ff" />
      <path d="M9 17 L20 19 L20 33 Z" fill="#6f60e0" />
      <path d="M31 17 L20 19 L20 33 Z" fill="#5b4dcc" />
    </svg>
  );
}
