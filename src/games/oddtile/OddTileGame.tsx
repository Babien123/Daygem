"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { ComboMeter } from "@/games/kit/Juice";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps } from "@/platform/types";
import { type Answer, createRounds, ROUND_MS, ROUNDS, type Round, scoreAnswer } from "./logic";
import { GlyphIcon } from "./Glyph";
import s from "./OddTile.module.css";

function transformFor(r: Round, odd: boolean): { transform: string; color: string } {
  const base = `hsl(${r.hue} 70% 68%)`;
  if (!odd) return { transform: "", color: base };
  switch (r.diff) {
    case "turn":
      return { transform: `rotate(${r.amount} 12 12)`, color: base };
    case "shade":
      return { transform: "", color: `hsl(${r.hue} 70% ${68 + r.amount}%)` };
    case "size":
      return { transform: `translate(12 12) scale(${r.amount}) translate(-12 -12)`, color: base };
    case "mirror":
      return { transform: "translate(24 0) scale(-1 1)", color: base };
  }
}

const DIFF_TEXT = { turn: "turned", shade: "a lighter shade", size: "smaller", mirror: "mirrored" };

export function OddTileGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [results, setResults] = useState<Answer[]>([]);
  const resultsRef = useRef<Answer[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;
  const answered = picked !== null || timedOut;

  const record = useCallback(
    (right: boolean) => {
      const a = scoreAnswer(right, performance.now() - askedAt.current, streakOf(resultsRef.current, (x) => x.right), r.size);
      resultsRef.current = [...resultsRef.current, a];
      setResults(resultsRef.current);
    },
    [r.size],
  );

  useEffect(() => {
    if (!gameStart.current) gameStart.current = performance.now();
    askedAt.current = performance.now();
    setPicked(null);
    setTimedOut(false);
    const id = window.setTimeout(() => {
      setTimedOut(true);
      record(false);
    }, ROUND_MS);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) return setIndex(index + 1);
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ perfect: all.every((a) => a.right), score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    if (!answered) return;
    const id = window.setTimeout(next, picked === r.odd ? 650 : 1600);
    return () => window.clearTimeout(id);
  }, [answered, next, picked, r.odd]);

  const pick = (i: number) => {
    if (answered) return;
    setPicked(i);
    record(i === r.odd);
  };

  const res = answered ? results[index] : undefined;
  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={res ? <PointsLine points={res.points} parts={[`${60 + r.size * 10} found`, `${res.speed} speed`]} multiplier={res.mult} missText={`It was ${DIFF_TEXT[r.diff]}`} /> : "Find the odd one"}
        score={sumPoints(results)}
        timer={!answered ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <ComboMeter streak={streakOf(results, (x) => x.right)} multiplier={comboMultiplier(streakOf(results, (x) => x.right))} />
      <div
        key={index}
        className={s.grid}
        data-testid="oddtile-grid"
        data-odd={r.odd}
        style={{ gridTemplateColumns: `repeat(${r.size}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${r.size}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: r.size * r.size }, (_, i) => {
          const t = transformFor(r, i === r.odd);
          return (
            <button
              key={i}
              type="button"
              className={s.tile}
              data-cell={i}
              data-state={answered ? (i === r.odd ? "odd" : i === picked ? "wrong" : undefined) : undefined}
              style={{ animationDelay: `${(Math.floor(i / r.size) + (i % r.size)) * 18}ms` }}
              onPointerDown={(e) => {
                e.preventDefault();
                pick(i);
              }}
              aria-label={`Tile ${i + 1}`}
            >
              <svg viewBox="0 0 24 24">
                <g transform={t.transform}>
                  <GlyphIcon glyph={r.glyph} color={t.color} />
                </g>
              </svg>
            </button>
          );
        })}
      </div>
      <p className={s.hint}>One symbol is turned, lighter, smaller or mirrored. Bigger grids score more.</p>
    </div>
  );
}
