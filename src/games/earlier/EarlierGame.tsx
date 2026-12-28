"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HUES, paint } from "@/components/play/palette";
import { GameHud } from "@/games/kit/GameHud";
import { ComboMeter, Spark } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { formatYear } from "./data";
import { Hourglass } from "./Hourglass";
import { type Answer, createRounds, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import { Drawing, huesOf, pictureOf } from "./Picture";
import s from "./Earlier.module.css";

/** Width of the time between the two, round by round, in percent of the line. */
const SPREAD = [86, 74, 63, 53, 44, 36, 29, 23, 18, 14];

export function EarlierGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"ask" | "reveal">("ask");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;

  const pick = useCallback(
    (side: 0 | 1 | null) => {
      if (phase !== "ask") return;
      const a = scoreAnswer(r, side, performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.right));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
    },
    [phase, r],
  );
  // The round timer is set when the round starts; it must call the latest pick, not the one from that
  // render (whose phase is still the previous round's "reveal", so the timeout would silently do nothing).
  const pickRef = useRef(pick);
  pickRef.current = pick;

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => pickRef.current(null), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      // Together, so the next pair never shows with its years already out.
      setPhase("ask");
      return setIndex(index + 1);
    }
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({ perfect: all.every((a) => a.right), score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    if (phase !== "reveal") return;
    const id = window.setTimeout(next, answersRef.current[index]?.right ? 1800 : 2800);
    return () => window.clearTimeout(id);
  }, [phase, next, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "ask" && (e.key === "1" || e.key === "ArrowLeft")) pick(0);
      if (phase === "ask" && (e.key === "2" || e.key === "ArrowRight")) pick(1);
      if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pick, next]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const gapText = r.gap === 1 ? "1 year apart" : `${r.gap} years apart`;
  const streak = streakOf(answers, (x) => x.right);
  const pictures = r.pair.map((ev) => pictureOf(ev.text));
  const hues = huesOf(pictures[0]!, pictures[1]!);
  // The line runs left to right through time, so once the years are out the earlier card's colour comes first.
  const [one, two] = a && r.first === 1 ? [hues[1], hues[0]] : hues;

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "ask" ? (
            "Which came first?"
          ) : a?.right ? (
            <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <Miss>
              {a?.picked === null ? "Time's up" : "Other way round"} · {gapText}
            </Miss>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      <div className={s.pair} data-testid="earlier-pair" data-first={r.first} data-phase={phase}>
        {r.pair.map((ev, side) => {
          const state = phase === "ask" ? "idle" : side === r.first ? "first" : "later";
          const picked = a?.picked === side;
          return (
            <button
              key={`${index}-${side}`}
              type="button"
              className={s.card}
              data-side={side}
              data-state={state}
              data-picked={picked || undefined}
              data-missed={(a && !a.right) || undefined}
              data-wrong={(picked && !a?.right) || undefined}
              onClick={() => pick(side as 0 | 1)}
              disabled={phase !== "ask"}
              style={paint(hues[side]!)}
            >
              <span className={`${k.keycap} ${s.key}`}>{side + 1}</span>
              <span className={s.scene}>
                <Drawing of={pictures[side]!} />
              </span>
              <span className={s.text}>{ev.text}</span>
              <span className={s.year} data-shown={phase === "reveal" || undefined}>
                {phase === "reveal" ? formatYear(ev.year) : "?"}
              </span>
              {phase === "reveal" && <span className={s.tag}>{side === r.first ? "First" : "Later"}</span>}
              {picked && a?.right && <Spark tone={a.multiplier >= 1.3 ? "great" : "good"} sparks={20} spread={150} />}
            </button>
          );
        })}
        <span className={s.middle} aria-hidden>
          <span key={index} className={s.turn} style={{ display: "block", "--ms": `${ROUND_MS}ms` } as CSSProperties}>
            <Hourglass running={phase === "ask"} />
          </span>
        </span>
      </div>

      <div className={s.line} role="img" aria-label={`Round ${index + 1}: events are closer together each round`}>
        <span className={s.span} style={{ "--w": `${SPREAD[index]}%`, "--one": HUES[one].a, "--two": HUES[two].a } as CSSProperties} />
        <span className={s.gap}>{a ? <b>{gapText}</b> : "? years apart"}</span>
      </div>
      <div className={s.foot}>
        <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
        <p className={`${k.hint} ${s.hint}`}>The pairs get closer in time every round.</p>
      </div>
    </div>
  );
}
