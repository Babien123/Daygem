"use client";

import { type CSSProperties, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Beside } from "@/games/headcount/beside";
import { GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import toys from "@/games/pairs/toys.module.css";
import type { GameViewProps } from "@/platform/types";
import { GlyphIcon } from "./Glyph";
import { type Answer, createRounds, ROUND_MS, ROUNDS, type Round, scoreAnswer } from "./logic";
import s from "./OddTile.module.css";

/** The tiles are blue, so the symbols keep away from the blues: the rest of the colour circle is stretched over them. */
const hueOf = (r: Round) => {
  const h = (r.hue * 270) / 360;
  return Math.round(h < 180 ? h : h + 90);
};

function transformFor(r: Round, odd: boolean): { transform?: string; color: string } {
  const hue = hueOf(r);
  const base = `hsl(${hue} 78% 68%)`;
  if (!odd) return { color: base };
  switch (r.diff) {
    case "turn":
      return { transform: `rotate(${r.amount} 12 12)`, color: base };
    case "shade":
      return { color: `hsl(${hue} 78% ${68 + r.amount}%)` };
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

  useLayoutEffect(() => {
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
        prompt={!res ? "Find the odd one" : res.right ? "Found it" : timedOut ? "Out of time" : "Not that one"}
        score={sumPoints(results)}
        timer={!answered ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <div className={k.duo}>
        <div className={k.fit}>
          <div key={index} className={s.grid} data-testid="oddtile-grid" data-odd={r.odd} data-done={answered || undefined} style={{ "--n": r.size } as CSSProperties}>
            {Array.from({ length: r.size * r.size }, (_, i) => {
              const t = transformFor(r, i === r.odd);
              const state = answered ? (i === r.odd ? "odd" : i === picked ? "wrong" : undefined) : undefined;
              return (
                <button
                  key={i}
                  type="button"
                  className={s.tile}
                  data-cell={i}
                  data-state={state}
                  style={{ "--d": `${(Math.floor(i / r.size) + (i % r.size)) * 18}ms` } as CSSProperties}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    pick(i);
                  }}
                  aria-label={`Tile ${i + 1}`}
                >
                  <span className={s.face}>
                    <svg viewBox="0 0 24 24" className={toys.keeps} aria-hidden>
                      <g transform="translate(0 1.3)" opacity="0.8">
                        <g transform={t.transform}>
                          <GlyphIcon glyph={r.glyph} color="var(--lo)" />
                        </g>
                      </g>
                      <g transform={t.transform}>
                        <GlyphIcon glyph={r.glyph} color={t.color} vein="var(--lo)" />
                      </g>
                    </svg>
                  </span>
                  {state === "odd" && res?.right && <Spark tone="great" sparks={14} spread={76} />}
                </button>
              );
            })}
          </div>
        </div>
        <Beside
          alone
          streak={streakOf(results, (x) => x.right)}
          hint="One symbol is turned, lighter, smaller or mirrored. Bigger grids score more."
          result={res && <PointsLine points={res.points} parts={[`${60 + r.size * 10} found`, `${res.speed} speed`]} multiplier={res.mult} missText={`It was ${DIFF_TEXT[r.diff]}`} />}
        />
      </div>
    </div>
  );
}
