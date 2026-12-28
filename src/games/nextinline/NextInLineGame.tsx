"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { ComboMeter, Spark } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createPuzzles, ROUNDS, scoreAnswer } from "./logic";
import s from "./NextInLine.module.css";

const REVEAL_MS = 1900;
/** The tiles come out of the distance, each a little bigger than the one before. In hundredths of the board's width. */
const SIZES = [23, 25, 27, 26, 28] as const;
const TILTS = [-4, 3, -2.5, 3, -3] as const;
/** How big the figures can be on a tile (part of its width), by the longest number of the round. */
const FIGURES = [0.6, 0.6, 0.56, 0.47, 0.38, 0.34, 0.29, 0.25] as const;
const say = (n: number) => n.toLocaleString("en-US");

export function NextInLineGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const puzzles = useMemo(() => createPuzzles(seed, difficulty), [seed, difficulty]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const p = puzzles[index]!;
  /** This round's answer: from then on the screen shows the rule. */
  const a = answers[index];
  const phase = a ? "reveal" : "ask";

  const pick = useCallback(
    (n: number | null) => {
      if (answersRef.current.length > index) return;
      const streak = streakOf(answersRef.current, (a) => a.correct);
      answersRef.current = [...answersRef.current, scoreAnswer(p, n, performance.now() - askedAt.current, streak)];
      setAnswers(answersRef.current);
    },
    [index, p],
  );

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    askedAt.current = performance.now();
  }, [index]);

  useEffect(() => {
    if (phase === "ask") {
      const id = window.setTimeout(() => pick(null), p.timeMs);
      return () => window.clearTimeout(id);
    }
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
  }, [phase, index, pick, onFinish, p.timeMs]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= 4) pick(p.options[n - 1]!);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pick, p]);

  const streak = streakOf(answers, (x) => x.correct);
  const longest = Math.max(...[...p.terms, ...p.options].map((n) => say(n).length));

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={!a ? "What comes next?" : a.correct ? <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} /> : <Miss>{a.picked == null ? "Time's up" : "Not that one"}</Miss>}
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `q${index}`, ms: p.timeMs } : null}
        wins={answers.map((x) => x.correct)}
      />

      <div className={k.duo}>
        <div className={`${k.stage} ${s.board}`}>
          <div className={s.march} key={index} data-phase={phase} data-right={a?.correct || undefined} style={{ ["--figures" as string]: FIGURES[Math.min(longest, 7)] }}>
            {[p.terms.slice(0, 3), p.terms.slice(3)].map((line, row) => (
              <div key={row} className={s.line}>
                {line.map((t, j) => {
                  const i = row * 3 + j;
                  return (
                    <span key={i} className={`${k.tile} ${s.term}`} style={{ ["--size" as string]: SIZES[i], ["--tilt" as string]: `${TILTS[i]}deg`, ["--i" as string]: i }}>
                      {say(t)}
                    </span>
                  );
                })}
                {row === 1 && (
                  <span className={s.goal} style={{ ["--i" as string]: p.terms.length }}>
                    <span className={s.halo} aria-hidden />
                    <span key={phase} className={`${k.tile} ${s.last}`} data-tone={a?.correct ? "good" : "hero"} data-open={!a || undefined}>
                      {a ? say(p.answer) : "?"}
                    </span>
                    {a?.correct && <Spark tone="great" sparks={16} spread={110} />}
                  </span>
                )}
              </div>
            ))}
          </div>
          <div className={s.rule} aria-live="polite">
            {a && <span>{`Rule: ${p.rule}`}</span>}
          </div>
        </div>

        <div className={s.side}>
          <div className={s.options} key={index}>
            {p.options.map((o, i) => (
              <button key={o} type="button" className={`${k.option} ${s.option}`} data-state={!a ? undefined : o === p.answer ? "answer" : o === a.picked ? "picked" : "dim"} onClick={() => pick(o)} disabled={!!a} style={{ ["--at" as string]: `${380 + i * 60}ms` }}>
                <span className={`${k.keycap} ${s.key}`}>{i + 1}</span>
                <span className="num">{say(o)}</span>
              </button>
            ))}
          </div>
          <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
        </div>
      </div>
    </div>
  );
}
