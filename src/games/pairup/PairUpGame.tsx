"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Beside } from "@/games/headcount/beside";
import { GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { comboLevel, sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { type Answer, createRounds, MISS_COST, roundMs, ROUNDS, scoreAnswer } from "./logic";
import { Quilt } from "./Quilt";
import s from "./PairUp.module.css";

/** The flash between the twins, from the edge of one tile to the edge of the other. */
function flashBetween(wall: HTMLElement): string {
  const [a, b] = [...wall.querySelectorAll<HTMLElement>("[data-pair]")].map((e) => ({ x: e.offsetLeft + e.offsetWidth / 2, y: e.offsetTop + e.offsetHeight / 2, w: e.offsetWidth }));
  if (!a || !b) return "";
  const far = Math.hypot(b.x - a.x, b.y - a.y);
  const [ux, uy] = [(b.x - a.x) / far, (b.y - a.y) / far];
  // The tiles are square and grow a little when they are found.
  const edge = (a.w * 0.56) / Math.max(Math.abs(ux), Math.abs(uy));
  const steps = Math.max(2, 2 * Math.round((far - 2 * edge) / (a.w * 0.5)));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const d = edge + ((far - 2 * edge) * i) / steps;
    const side = i === 0 || i === steps ? 0 : a.w * (i % 2 ? 0.14 : -0.14);
    return `${i ? "L" : "M"}${(a.x + ux * d - uy * side).toFixed(1)} ${(a.y + uy * d + ux * side).toFixed(1)}`;
  }).join(" ");
}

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
  const wallRef = useRef<HTMLDivElement>(null);
  const [flash, setFlash] = useState("");
  const r = rounds[index]!;

  const settle = useCallback(
    (right: boolean) => {
      const a = scoreAnswer(right, performance.now() - askedAt.current, missRef.current, streakOf(resultsRef.current, (x) => x.right && !x.misses));
      resultsRef.current = [...resultsRef.current, a];
      setResults(resultsRef.current);
      setAnswer(a);
      setSel(null);
      if (right && wallRef.current) setFlash(flashBetween(wallRef.current));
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
      setFlash("");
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

  const n = r.tiles.length;
  // A wide wall on a computer. A phone gets the same wall standing up, with the tiles in the same order.
  const long = n <= 9 ? (n === 8 ? 4 : 3) : n >= 20 ? 5 : 4;
  const short = Math.ceil(n / long);
  const done = answer ? (answer.right ? "right" : "timeout") : undefined;

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Wall"
        prompt={answer ? (answer.right ? "Twins!" : "Time! There they are") : sel !== null ? "Now its twin" : misses ? `Not a pair · −${MISS_COST}` : "Find the two identical tiles"}
        score={sumPoints(results)}
        timer={!answer ? { key: `t${index}`, ms: roundMs(n) } : null}
      />
      <div className={k.duo}>
        <div className={s.fit}>
          <div key={index} ref={wallRef} className={s.wall} data-testid="pairup-wall" data-done={done} style={{ "--long": long, "--short": short } as CSSProperties}>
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
                  style={{ "--d": `${i * 22}ms` } as CSSProperties}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    tap(i);
                  }}
                  onClick={(e) => e.detail === 0 && tap(i)}
                  aria-label={`Tile ${i + 1}`}
                >
                  <span className={s.face}>
                    <Quilt cells={t} k={r.k} palette={r.palette} />
                  </span>
                  {answer?.right && inPair && <Spark tone="great" sparks={12} spread={70} />}
                </button>
              );
            })}
            {flash && (
              <svg className={s.flash} aria-hidden>
                {["glow", "gold", "core"].map((look) => (
                  <path key={look} d={flash} pathLength={1} data-look={look} />
                ))}
              </svg>
            )}
          </div>
        </div>
        <Beside
          alone
          streak={streakOf(results, (x) => x.right && !x.misses)}
          hint={index >= 4 ? "Careful: a turned copy is not a twin." : "Tap one tile, then its twin. A wrong pair costs points and your combo."}
          result={answer && <PointsLine points={answer.points} parts={[`${answer.base} pair`, `${answer.speed} speed`]} multiplier={answer.mult} missText="+0 · combo lost" silent />}
        />
      </div>
    </div>
  );
}
