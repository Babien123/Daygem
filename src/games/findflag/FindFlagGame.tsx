"use client";

import { type CSSProperties, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Flag, preloadFlags } from "@/games/flags/Flag";
import { themeLabel } from "@/games/flags/themes";
import { GameHud } from "@/games/kit/GameHud";
import { ComboMeter, Spark } from "@/games/kit/Juice";
import m from "@/games/kit/MapBoard.module.css";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import s from "./FindFlag.module.css";

const REGION: Record<string, string> = { europe: "Europe", asia: "Asia", africa: "Africa", "north-america": "North America", "south-america": "South America", oceania: "Oceania" };
/** The cards lie a little askew, like the ones on the cover. */
const LEAN = [-2.2, 1.6, 1.9, -1.5];

export function FindFlagGame({ seed, theme, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed, theme), [seed, theme]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"ask" | "reveal">("ask");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;

  // Forty small files: fetch this round's and the next round's flags ahead.
  useEffect(() => preloadFlags(rounds.slice(index, index + 2).flatMap((x) => x.options.map((o) => o.c))), [rounds, index]);

  const pick = useCallback(
    (code: string | null) => {
      if (phase !== "ask") return;
      const a = scoreAnswer(r, code, performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.right));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
    },
    [phase, r],
  );
  // The round timer must call the latest pick, not the one from the render that set it.
  const pickRef = useRef(pick);
  pickRef.current = pick;

  useLayoutEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    setPhase("ask");
    const id = window.setTimeout(() => pickRef.current(null), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) return setIndex(index + 1);
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({ perfect: all.every((a) => a.right), score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    if (phase !== "reveal") return;
    // A miss stays longer: every flag gets its name, so you learn the lookalikes.
    const id = window.setTimeout(next, answersRef.current[index]?.right ? 1300 : 3000);
    return () => window.clearTimeout(id);
  }, [phase, next, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (phase === "ask" && n >= 1 && n <= 4) pick(r.options[n - 1]!.c);
      if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pick, next, r]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const streak = streakOf(answers, (x) => x.right);

  return (
    <div className={m.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "ask" ? (
            "Which is its flag?"
          ) : a?.right ? (
            <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <Miss>{a?.picked ? "Wrong flag" : "Time's up"}</Miss>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />

      <div className={`${k.stage} ${s.card}`} key={`c${index}`} data-correct={a ? a.right : undefined} data-testid="findflag-card" data-answer={r.country.c}>
        <span className={s.region}>
          {theme && theme !== "world" ? themeLabel(theme) : REGION[r.country.region]}
          <span className={s.tier} role="img" aria-label={`Difficulty ${r.country.t} of 3`}>
            {[1, 2, 3].map((t) => (
              <i key={t} data-on={t <= r.country.t || undefined} />
            ))}
          </span>
        </span>
        <b className={s.country} data-long={r.country.name.length > 14 || undefined}>{r.country.name}</b>
      </div>

      <div className={s.grid} key={`g${index}`}>
        {r.options.map((o, n) => {
          const state = phase === "ask" ? "idle" : o.c === r.country.c ? "answer" : o.c === a?.picked ? "picked" : "dim";
          return (
            <button
              key={o.c}
              type="button"
              className={s.pick}
              data-state={state}
              data-code={o.c}
              onClick={() => pick(o.c)}
              disabled={phase !== "ask"}
              aria-label={phase === "ask" ? `Flag ${n + 1}` : `Flag of ${o.name}`}
              style={{ "--lean": `${LEAN[(index + n) % 4]}deg`, "--in": `${80 + n * 70}ms` } as CSSProperties}
            >
              <span className={s.flagBox}>
                <Flag code={o.c} label="">
                  {(state === "answer" || state === "picked") && <span className={s.mark}>{state === "answer" ? "✓" : "✕"}</span>}
                </Flag>
              </span>
              <span className={k.keycap}>{n + 1}</span>
              {phase === "reveal" && (
                <span className={s.name}>
                  {o.name}
                  {state === "picked" && r.lookalike.includes(o.c) ? " · lookalike" : ""}
                </span>
              )}
              {state === "answer" && a?.right && <Spark tone={a.multiplier >= 1.3 ? "great" : "good"} spread={110} sparks={16} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
