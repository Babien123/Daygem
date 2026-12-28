"use client";

import { type CSSProperties, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Beside } from "@/games/headcount/beside";
import { GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import toys from "@/games/pairs/toys.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { ANSWER_MS, type Answer, createRounds, ROUNDS, scoreAnswer, STEP_PAUSE_MS } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Sleight.module.css";

type Phase = "show" | "cover" | "shuffle" | "pick" | "reveal";
const FLIP_MS = 420;
const REVEAL_MS = 1700;

/** The shape of a card and the space between two, in card widths. The same numbers stand in the CSS. */
const TALL = 1.36;
const GAP = 0.13;

/**
 * How a card gets from slot a to slot b: a bow to its own left, so that two that trade places pass each other, and a
 * trail that lags behind it. In % of the card, for the row (`w`) and for the two rows of a standing phone (`t`).
 */
function path(a: number, b: number): CSSProperties {
  const bow = 0.2 + Math.abs(b - a) * 0.055;
  const vars: Record<string, string> = {};
  for (const [name, dx, dy] of [
    ["w", (b - a) * (1 + GAP), 0],
    ["t", ((b - a) * (1 + GAP)) / 2, ((b % 2) - (a % 2)) * (TALL + GAP)],
  ] as const) {
    const far = Math.hypot(dx, dy) || 1;
    vars[`--ox-${name}`] = `${((dy / far) * bow * TALL * 100).toFixed(1)}%`;
    vars[`--oy-${name}`] = `${((-dx / far) * bow * 100).toFixed(1)}%`;
    vars[`--lx-${name}`] = `${(-dx * 14).toFixed(1)}%`;
    vars[`--ly-${name}`] = `${((-dy / TALL) * 14).toFixed(1)}%`;
  }
  return vars as CSSProperties;
}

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
  const [arcs, setArcs] = useState<Record<number, readonly [number, number]>>({}); // tileId → from and to slot of the current move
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
  useLayoutEffect(() => {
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
        const moves: Record<number, readonly [number, number]> = {};
        for (const [a, b] of step) {
          const ta = current.indexOf(a);
          const tb = current.indexOf(b);
          next[ta] = b;
          next[tb] = a;
          moves[ta] = [a, b];
          moves[tb] = [b, a];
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

      <div className={`${k.stage} ${s.table}`}>
        <div
          className={s.row}
          data-phase={phase}
          style={{ "--n": round.tiles, "--swap": `${round.swapMs}ms` } as CSSProperties}
          key={`row${index}`}
        >
          {slotOf.map((slot, id) => {
            const hasGem = id === round.start;
            const move = arcs[id];
            const state = phase === "reveal" ? (hasGem ? "gem" : slot === pickSlot ? "wrong" : "other") : undefined;
            return (
              <button
                key={id}
                type="button"
                className={s.tile}
                style={{ "--slot": slot, "--low": slot % 2, "--id": id } as CSSProperties}
                onClick={() => answer(slot)}
                disabled={phase !== "pick"}
                data-state={state}
                data-dir={move ? (move[1] > move[0] ? "over" : "under") : undefined}
                data-picked={phase === "reveal" && slot === pickSlot}
                aria-label={`Tile ${slot + 1}`}
              >
                <span key={move ? `m${stepNo}` : "still"} className={s.arc} style={move && path(...move)}>
                  <span className={s.flip} data-up={faceUp}>
                    <span className={s.front} data-gem={hasGem || undefined}>
                      {hasGem ? <Gem /> : state === "wrong" ? <Cross /> : <Diamond hollow />}
                    </span>
                    <span className={s.back}>
                      <Diamond />
                    </span>
                  </span>
                  <span className={`${k.keycap} ${s.key}`} aria-hidden>
                    {slot + 1}
                  </span>
                </span>
                {state === "gem" && last?.correct && <Spark tone="great" sparks={16} spread={110} />}
              </button>
            );
          })}
        </div>
      </div>

      <Beside
        streak={streak}
        hint={
          phase === "pick" ? (
            <>
              Tap the card with the gem<span className={k.keys}> · or press 1–{round.tiles}</span>
            </>
          ) : (
            `${round.steps.length} moves${round.steps.some((st) => st.length > 1) ? ", some at the same time" : ""}`
          )
        }
        result={last && <PointsLine points={last.points} parts={[`${last.base}`, `${last.bonus} speed`]} multiplier={last.multiplier} missText={pickSlot === null ? "+0 · no answer" : "+0 · combo lost"} />}
      />
    </div>
  );
}

/** The mark on the back of a card, or only its outline: nothing here. */
function Diamond({ hollow }: { hollow?: boolean }) {
  return (
    <svg viewBox="0 0 60 60" className={`${s.emblem} ${toys.keeps}`} aria-hidden>
      {hollow ? (
        <path d="M30 9 L48 30 L30 51 L12 30 Z" fill="none" stroke="rgb(var(--hero-tint))" strokeWidth="3" strokeLinejoin="round" opacity="0.5" />
      ) : (
        <>
          <path d="M30 3 L54 30 L30 57 L6 30 Z" fill="rgb(var(--hero-tint))" opacity="0.5" />
          <path d="M30 13 L45 30 L30 47 L15 30 Z" fill="#fff" opacity="0.88" />
          <path d="M30 13 L45 30 H15 Z" fill="rgb(var(--hero-tint))" opacity="0.6" />
        </>
      )}
    </svg>
  );
}

/** On the card you took, when the gem was somewhere else. */
const Cross = () => (
  <svg viewBox="0 0 60 60" className={`${s.emblem} ${toys.keeps}`} aria-hidden>
    <path d="M16 16 L44 44 M44 16 L16 44" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity="0.9" />
  </svg>
);

/** The gem from the cover. */
function Gem() {
  return (
    <svg viewBox="-58 -62 116 124" className={`${s.gem} ${toys.keeps}`} aria-hidden>
      <defs>
        <radialGradient id="sleight-glow">
          <stop offset="0" stopColor="#4fd8ff" stopOpacity="0.75" />
          <stop offset="0.5" stopColor="#4fb8ff" stopOpacity="0.32" />
          <stop offset="1" stopColor="#4fb8ff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle r="78" fill="url(#sleight-glow)" />
      <g transform="translate(0 -5)">
        <path d="M-46 -14 L-27 -40 L-16 -14 Z" fill="#7fe9ff" />
        <path d="M-27 -40 L27 -40 L16 -14 L-16 -14 Z" fill="#e6fdff" />
        <path d="M27 -40 L46 -14 L16 -14 Z" fill="#35b4f0" />
        <path d="M-46 -14 L-16 -14 L0 50 Z" fill="#2fa8ee" />
        <path d="M-16 -14 L16 -14 L0 50 Z" fill="#62d4ff" />
        <path d="M16 -14 L46 -14 L0 50 Z" fill="#1565c8" />
        <path d="M-46 -14 L-27 -40 L27 -40 L46 -14 L0 50 Z" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M-20 -34 L-8 -34 L-14 -20 Z" fill="#fff" opacity="0.9" />
      </g>
      <path className={s.glint} d="M38 -52 L41 -41 L52 -38 L41 -35 L38 -24 L35 -35 L24 -38 L35 -41 Z" fill="#fff" />
      <path className={s.glint} d="M-34 14 L-32 22 L-24 24 L-32 26 L-34 34 L-36 26 L-44 24 L-36 22 Z" fill="#fff" />
    </svg>
  );
}
