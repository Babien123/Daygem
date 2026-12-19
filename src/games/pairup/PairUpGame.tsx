"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { Burst } from "@/games/kit/observation-fx";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { comboLevel, sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { type Answer, createRounds, MISS_COST, roundMs, ROUNDS, scoreAnswer } from "./logic";
import { Quilt } from "./Quilt";
import s from "./PairUp.module.css";

export function PairUpGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  const [bad, setBad] = useState<{ a: number; b: number; n: number } | null>(null);
  const [misses, setMisses] = useState(0);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [results, setResults] = useState<Answer[]>([]);
  const resultsRef = useRef<Answer[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const missRef = useRef(0);
  const r = rounds[index]!;

  const settle = useCallback(
    (right: boolean) => {
      const a = scoreAnswer(right, performance.now() - askedAt.current, missRef.current, streakOf(resultsRef.current, (x) => x.right && !x.misses));
      resultsRef.current = [...resultsRef.current, a];
      setResults(resultsRef.current);
      setAnswer(a);
      setSel(null);
      if (right) sfx.correct(comboLevel(a.mult));
      else sfx.timeUp();
    },
    [],
  );
  const settleRef = useRef(settle);
  useEffect(() => {
    settleRef.current = settle;
  });

  // Round clock.
  useEffect(() => {
    if (!gameStart.current) gameStart.current = performance.now();
    askedAt.current = performance.now();
    const id = window.setTimeout(() => settleRef.current(false), roundMs(rounds[index]!.tiles.length));
    return () => window.clearTimeout(id);
  }, [index, rounds]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      setIndex(index + 1);
      setAnswer(null);
      setBad(null);
      setMisses(0);
      missRef.current = 0;
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    if (!answer) return;
    const id = window.setTimeout(next, answer.right ? 1100 : 2000);
    return () => window.clearTimeout(id);
  }, [answer, next]);

  const tap = (i: number) => {
    if (answer) return;
    if (sel === null) {
      setSel(i);
      sfx.select(i);
      return;
    }
    if (sel === i) {
      setSel(null);
      sfx.back();
      return;
    }
    const [a, b] = r.pair;
    if ((sel === a && i === b) || (sel === b && i === a)) {
      setSel(i);
      settle(true);
      return;
    }
    missRef.current += 1;
    setMisses(missRef.current);
    setBad({ a: sel, b: i, n: missRef.current });
    setSel(null);
    sfx.wrong();
  };

  useEffect(() => {
    if (!bad) return;
    const id = window.setTimeout(() => setBad(null), 500);
    return () => window.clearTimeout(id);
  }, [bad]);

  const cols = r.tiles.length <= 9 ? 3 : r.tiles.length >= 20 ? 5 : 4;
  const colsSm = Math.min(cols, 4);
  const center = (i: number, c: number) => ({ x: ((i % c) + 0.5) * (100 / c), y: (Math.floor(i / c) + 0.5) * (100 / Math.ceil(r.tiles.length / c)) });

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Wall"
        prompt={
          answer ? (
            <PointsLine
              points={answer.points}
              parts={[`${answer.base} pair`, `${answer.speed} speed`]}
              multiplier={answer.mult}
              missText="Time! There they are"
              silent
            />
          ) : misses ? (
            <span className={s.warn}>Not a pair · −{MISS_COST * misses}</span>
          ) : sel !== null ? (
            "Now its twin"
          ) : (
            "Find the two identical tiles"
          )
        }
        score={sumPoints(results)}
        timer={!answer ? { key: `t${index}`, ms: roundMs(r.tiles.length) } : null}
      />
      <div
        key={index}
        className={s.wall}
        data-testid="pairup-wall"
        data-done={answer ? (answer.right ? "right" : "timeout") : undefined}
        style={{ ["--c" as string]: cols, ["--cs" as string]: colsSm }}
      >
        {r.tiles.map((t, i) => {
          const inPair = i === r.pair[0] || i === r.pair[1];
          return (
            <button
              key={i}
              type="button"
              className={s.tile}
              data-pair={inPair ? "1" : undefined}
              data-sel={sel === i || undefined}
              data-bad={(bad && (bad.a === i || bad.b === i) && bad.n) || undefined}
              data-reveal={(answer && inPair) || undefined}
              style={{ animationDelay: `${i * 22}ms` }}
              onPointerDown={(e) => {
                e.preventDefault();
                tap(i);
              }}
              onClick={(e) => e.detail === 0 && tap(i)}
              aria-label={`Tile ${i + 1}`}
            >
              <Quilt cells={t} k={r.k} palette={r.palette} />
            </button>
          );
        })}
        {answer?.right &&
          r.pair.map((p) => {
            const c = center(p, cols);
            return <Burst key={p} x={c.x} y={c.y} color="#4fbf8b" />;
          })}
      </div>
      <p className={s.hint}>{index >= 4 ? "Careful: a turned copy is not a twin." : "Tap one tile, then its twin. A wrong pair costs points and your combo."}</p>
    </div>
  );
}
