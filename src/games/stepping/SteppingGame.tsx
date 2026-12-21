"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Burst } from "@/games/kit/numbersKit";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createGrids, GRIDS, gridMs, links, neighbours, type Result, scoreGrid } from "./logic";
import s from "./Stepping.module.css";

export function SteppingGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const grids = useMemo(() => createGrids(seed, difficulty), [seed, difficulty]);
  const ROUND_MS = gridMs(difficulty);
  const [index, setIndex] = useState(0);
  const g = grids[index]!;
  const [path, setPath] = useState<number[]>([0]);
  const [bad, setBad] = useState(0);
  const [wrong, setWrong] = useState<{ cell: number; n: number } | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [burst, setBurst] = useState(0);
  const resultsRef = useRef<Result[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const res = results.length > index ? results[index] : undefined;
  const head = path[path.length - 1]!;

  const finishGrid = useCallback(
    (solved: boolean, steps: number, b: number) => {
      if (resultsRef.current.length > index) return;
      const r = scoreGrid(g, solved, performance.now() - shownAt.current, steps, b, streakOf(resultsRef.current, (x) => x.solved), ROUND_MS);
      resultsRef.current = [...resultsRef.current, r];
      setResults(resultsRef.current);
      if (solved) {
        setBurst((k) => k + 1);
        sfx.solved();
      }
    },
    [g, index, ROUND_MS],
  );
  const timeUp = useRef(() => {});
  timeUp.current = () => finishGrid(false, path.length - 1, bad);

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => timeUp.current(), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index, ROUND_MS]);

  const tap = (i: number) => {
    if (res) return;
    const at = path.indexOf(i);
    if (at >= 0) {
      if (at === path.length - 1) return;
      setPath(path.slice(0, at + 1));
      sfx.back();
      return;
    }
    if (!neighbours(g.rows, g.cols, head).includes(i)) {
      setWrong((w) => ({ cell: i, n: (w?.n ?? 0) + 1 }));
      sfx.tap();
      return;
    }
    if (!links(g.cells[head]!, g.cells[i]!)) {
      setBad((b) => b + 1);
      setWrong((w) => ({ cell: i, n: (w?.n ?? 0) + 1 }));
      sfx.wrong();
      return;
    }
    const next = [...path, i];
    setPath(next);
    if (i === g.goal) finishGrid(true, next.length - 1, bad);
    else sfx.hit(Math.min(6, next.length - 1));
  };

  const next = useCallback(() => {
    if (resultsRef.current.length <= index) return;
    if (index + 1 < GRIDS) {
      setPath([0]);
      setBad(0);
      setWrong(null);
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({
      score: sumPoints(all),
      rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
      durationMs: Math.round(performance.now() - gameStart.current),
      perfect: all.every((r) => r.solved && r.penalty === 0),
    });
  }, [index, onFinish]);

  const shown = res && !res.solved ? g.route : path;
  const near = res ? [] : neighbours(g.rows, g.cols, head).filter((j) => !path.includes(j));
  const pts = shown.map((i) => `${(i % g.cols) + 0.5},${Math.floor(i / g.cols) + 0.5}`).join(" ");

  return (
    <div className={s.game} data-testid="stepping" data-round={index} data-route={g.route.join(",")} data-head={head} data-result={res ? (res.solved ? "solved" : "timeout") : undefined}>
      <GameHud
        round={index + 1}
        rounds={GRIDS}
        label="Grid"
        prompt={
          !res ? (
            wrong && wrong.n > 0 && !neighbours(g.rows, g.cols, head).includes(wrong.cell) && !path.includes(wrong.cell) ? (
              "Step to a neighbour of your last number"
            ) : wrong && neighbours(g.rows, g.cols, head).includes(wrong.cell) && !path.includes(wrong.cell) ? (
              <span className={s.bad}>
                {g.cells[head]} and {g.cells[wrong.cell]} don&apos;t divide
              </span>
            ) : (
              "Divide or multiply your way across"
            )
          ) : res.solved ? (
            <PointsLine points={res.points} parts={[`${res.base} grid`, `${res.speed} speed`, ...(res.bonus ? ["100 shortest"] : []), ...(res.penalty ? [`−${res.penalty} bad steps`] : [])]} multiplier={res.multiplier} silent />
          ) : (
            <span className={s.bad}>
              <MissSound />
              Time&apos;s up · here&apos;s a way
            </span>
          )
        }
        score={sumPoints(results)}
        timer={!res ? { key: `g${index}`, ms: ROUND_MS } : null}
      />
      <div className={s.boardWrap} key={`b${index}`} data-result={res ? (res.solved ? "solved" : "timeout") : undefined}>
        <Burst k={burst} big />
        <div className={s.board} style={{ gridTemplateColumns: `repeat(${g.cols}, minmax(0, 1fr))`, aspectRatio: `${g.cols} / ${g.rows}`, maxWidth: `clamp(${Math.round((260 * g.cols) / g.rows)}px, calc((100svh - 340px) * ${g.cols / g.rows}), 440px)` }}>
          <svg className={s.trail} viewBox={`0 0 ${g.cols} ${g.rows}`} aria-hidden>
            {shown.length > 1 && <polyline points={pts} className={s.line} data-reveal={(res && !res.solved) || undefined} />}
          </svg>
          {g.cells.map((v, i) => {
            const order = shown.indexOf(i);
            const isHead = !res && i === head;
            return (
              <button
                key={i}
                type="button"
                className={s.cell}
                data-cell={i}
                data-on={order >= 0 || undefined}
                data-head={isHead || undefined}
                data-goal={i === g.goal || undefined}
                data-start={i === 0 || undefined}
                data-near={near.includes(i) || undefined}
                data-wrong={(wrong?.cell === i && !res) || undefined}
                data-solved={(res?.solved && order >= 0) || undefined}
                style={res?.solved && order >= 0 ? { animationDelay: `${order * 45}ms` } : undefined}
                onClick={() => tap(i)}
                disabled={!!res}
                aria-label={`${v}${i === g.goal ? ", goal" : ""}${order >= 0 ? `, step ${order}` : ""}`}
              >
                <span key={wrong?.cell === i ? wrong.n : 0} className={`${s.v} num`} data-shake={(wrong?.cell === i && !res) || undefined}>
                  {v}
                </span>
                {i === g.goal && order < 0 && <span className={s.flag}>Goal</span>}
              </button>
            );
          })}
        </div>
      </div>
      <div className={s.actions}>
        {!res ? (
          <>
            <button
              type="button"
              className={s.ghost}
              disabled={path.length < 2}
              onClick={() => {
                setPath(path.slice(0, -1));
                sfx.back();
              }}
            >
              Back
            </button>
            <span className={s.status}>
              <b className="num">{path.length - 1}</b> step{path.length === 2 ? "" : "s"} · shortest is {g.shortest}
            </span>
          </>
        ) : (
          <button type="button" className={s.primary} onClick={next} ref={focusNoScroll} data-testid="stepping-next">
            {index + 1 < GRIDS ? "Next grid" : "See results"}
          </button>
        )}
      </div>
    </div>
  );
}
