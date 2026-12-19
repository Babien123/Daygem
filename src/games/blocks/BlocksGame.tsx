"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps } from "@/platform/types";
import { type Answer, createRounds, rotate, ROUND_MS_BY, ROUNDS, scoreAnswer } from "./logic";
import { Stack } from "./Stack";
import s from "./Blocks.module.css";

export function BlocksGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed, difficulty), [seed, difficulty]);
  const ROUND_MS = ROUND_MS_BY[difficulty];
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"ask" | "reveal">("ask");
  const [typed, setTyped] = useState("");
  const [turns, setTurns] = useState(0);
  const [results, setResults] = useState<Answer[]>([]);
  const resultsRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;
  const view = useMemo(() => {
    let h = r.heights;
    for (let k = 0; k < turns % 4; k++) h = rotate(h);
    return h;
  }, [r, turns]);

  const submit = useCallback(
    (value: string) => {
      if (phase !== "ask") return;
      const a = scoreAnswer(r, value === "" ? null : Number(value), performance.now() - shownAt.current, streakOf(resultsRef.current, (x) => x.right), ROUND_MS);
      resultsRef.current = [...resultsRef.current, a];
      setResults(resultsRef.current);
      setPhase("reveal");
    },
    [phase, r, ROUND_MS],
  );

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    setPhase("ask");
    setTyped("");
    setTurns(0);
  }, [index]);

  useEffect(() => {
    if (phase !== "ask") return;
    const id = window.setTimeout(() => submit(typed), ROUND_MS - (performance.now() - shownAt.current));
    return () => window.clearTimeout(id);
  }, [phase, submit, typed, ROUND_MS]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) return setIndex(index + 1);
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ perfect: all.every((a) => a.right), score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  const key = (k: string) => {
    if (phase !== "ask") return;
    if (k === "⌫") return setTyped((t) => t.slice(0, -1));
    if (k === "✓") return typed && submit(typed);
    setTyped((t) => (t.length >= 2 ? t : (t + k).replace(/^0+(?=\d)/, "")));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "reveal" && e.key === "Enter") return next();
      if (/^[0-9]$/.test(e.key)) key(e.key);
      if (e.key === "Backspace") key("⌫");
      if (e.key === "Enter") key("✓");
      if (e.key === "r" || e.key === "R") setTurns((t) => t + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase === "reveal" ? results[index] : undefined;
  const tone = res ? (res.right ? "right" : "wrong") : "idle";
  const columns = r.heights.flat();
  const hiddenUnder = columns.reduce((a, h) => a + Math.max(0, h - 1), 0);

  return (
    <div className={s.game} data-wide>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Stack"
        prompt={
          res ? (
            <PointsLine points={res.points} parts={res.right ? ["150 exact", `${res.speed} speed`] : res.off === 1 ? ["50 off by one"] : []} multiplier={res.multiplier} missText={`It was ${r.total}`} />
          ) : (
            "How many cubes?"
          )
        }
        score={sumPoints(results)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <div className={s.play}>
      <div className={s.stage} data-testid="blocks-stage" data-total={r.total} data-phase={phase} data-tone={tone}>
        <Stack key={`${index}-${turns}`} heights={view} tone={tone} className={s.stack} />
        <span className={s.answer} data-tone={tone}>
          {res ? (
            <>
              <b>{r.total}</b>
              <span>
                {res.given === null ? "no answer" : res.right ? "exactly" : `you said ${res.given}`} · {hiddenUnder} hidden under the tops
              </span>
            </>
          ) : (
            <b className={s.typed}>{typed || "?"}</b>
          )}
        </span>
        <button type="button" className={s.turn} onClick={() => setTurns((t) => t + 1)} aria-label="Turn the view">
          ↻ Turn
        </button>
      </div>
      <div className={s.side}>
      {phase === "ask" ? (
        <div className={s.pad}>
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "✓"].map((k) => (
            <button key={k} type="button" className={s.key} data-k={k} onClick={() => key(k)} aria-label={k === "⌫" ? "Delete" : k === "✓" ? "Submit" : k} disabled={k === "✓" && !typed}>
              {k}
            </button>
          ))}
        </div>
      ) : (
        <div className={s.footer}>
          <span className={s.note}>{r.heights.length}×{r.heights.length} grid, tallest column {Math.max(...columns)}.</span>
          <button type="button" className={s.next} onClick={next} ref={focusNoScroll}>
            {index + 1 < ROUNDS ? "Next stack" : "See results"} →
          </button>
        </div>
      )}
      </div>
      </div>
    </div>
  );
}
