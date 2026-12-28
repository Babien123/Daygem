"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type HueId, paint } from "@/components/play/palette";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { SolveBurst } from "@/games/kit/logic-kit";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { Tool, Tools } from "@/games/kit/Tools";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createGrids, GRIDS, gridMs, links, neighbours, type Result, scoreGrid } from "./logic";
import { Flag, Pond } from "./Pond";
import s from "./Stepping.module.css";

/** What a step does: 6 to 18 is ×3, 18 to 9 is ÷2. */
const stepSign = (a: number, b: number) => (b > a ? `×${b / a}` : `÷${a / b}`);

export function SteppingGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const grids = useMemo(() => createGrids(seed, difficulty), [seed, difficulty]);
  const ROUND_MS = gridMs(difficulty);
  const [index, setIndex] = useState(0);
  const g = grids[index]!;
  const [path, setPath] = useState<number[]>([0]);
  const [bad, setBad] = useState(0);
  /** The last stone that couldn't be stepped on: too far away, or the numbers don't divide. */
  const [wrong, setWrong] = useState<{ cell: number; far: boolean; n: number } | null>(null);
  /** Where the last hop came from. */
  const [hop, setHop] = useState<number | null>(null);
  const [results, setResults] = useState<Result[]>([]);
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
      if (solved) sfx.solved();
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

  const walk = (next: number[], from: number | null) => {
    setPath(next);
    setHop(from);
    setWrong(null);
  };

  const tap = (i: number) => {
    if (res) return;
    const at = path.indexOf(i);
    if (at >= 0) {
      if (at === path.length - 1) return;
      walk(path.slice(0, at + 1), null);
      sfx.back();
      return;
    }
    if (!neighbours(g.rows, g.cols, head).includes(i)) {
      setWrong((w) => ({ cell: i, far: true, n: (w?.n ?? 0) + 1 }));
      sfx.tap();
      return;
    }
    if (!links(g.cells[head]!, g.cells[i]!)) {
      setBad((b) => b + 1);
      setWrong((w) => ({ cell: i, far: false, n: (w?.n ?? 0) + 1 }));
      sfx.wrong();
      return;
    }
    const next = [...path, i];
    walk(next, head);
    if (i === g.goal) finishGrid(true, next.length - 1, bad);
    else sfx.hit(Math.min(6, next.length - 1));
  };

  const next = useCallback(() => {
    if (resultsRef.current.length <= index) return;
    if (index + 1 < GRIDS) {
      setPath([0]);
      setBad(0);
      setWrong(null);
      setHop(null);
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
  const steps = path.length - 1;
  const row = (i: number) => Math.floor(i / g.cols);
  const col = (i: number) => i % g.cols;
  const outcome = res ? (res.solved ? "solved" : "timeout") : undefined;

  return (
    <div className={s.game} data-testid="stepping" data-round={index} data-route={g.route.join(",")} data-head={head} data-result={outcome}>
      <GameHud
        round={index + 1}
        rounds={GRIDS}
        label="Grid"
        prompt={
          !res ? (
            wrong?.far ? (
              "Step to a neighbour of your last number"
            ) : wrong ? (
              <Miss key={wrong.n} silent>
                {g.cells[head]} and {g.cells[wrong.cell]} don&apos;t divide
              </Miss>
            ) : (
              "Divide or multiply your way across"
            )
          ) : res.solved ? (
            <PointsLine points={res.points} parts={[`${res.base} grid`, `${res.speed} speed${res.penalty ? ` − ${res.penalty} bad steps` : ""}`, ...(res.bonus ? ["100 shortest"] : [])]} multiplier={res.multiplier} silent />
          ) : (
            <Miss>Time&apos;s up · here&apos;s a way</Miss>
          )
        }
        score={sumPoints(results)}
        timer={!res ? { key: `g${index}`, ms: ROUND_MS } : null}
        wins={results.map((r) => r.solved)}
      />
      <div className={k.duo}>
        <div className={`${k.stage} ${s.stage}`} data-result={outcome} style={{ ["--cols" as string]: g.cols, ["--rows" as string]: g.rows }}>
          <Pond />
          <div className={s.board} key={`b${index}`}>
            {g.cells.map((v, i) => {
              const order = shown.indexOf(i);
              const isHead = !res && i === head;
              const isWrong = wrong?.cell === i && !res;
              const hue: HueId = isWrong && !wrong.far ? "ruby" : order >= 0 ? (res?.solved ? "green" : res ? "amber" : "gold") : i === g.goal ? "pink" : near.includes(i) ? "ice" : "blue";
              const style: Record<string, string | number> = { ["--i"]: row(i) + col(i), ["--order"]: Math.max(0, order) };
              if (isHead && hop !== null) Object.assign(style, { ["--dx"]: col(hop) - col(i), ["--dy"]: row(hop) - row(i) });
              return (
                <button
                  key={i}
                  type="button"
                  className={`${k.tile} ${s.cell}`}
                  data-cell={i}
                  data-shape={(i * 7 + index) % 4}
                  data-lit={order >= 0 || undefined}
                  data-head={isHead || undefined}
                  data-goal={i === g.goal || undefined}
                  data-near={near.includes(i) || undefined}
                  data-far={(!res && order < 0 && i !== g.goal && !near.includes(i)) || undefined}
                  data-solved={(res?.solved && order >= 0) || undefined}
                  data-long={v > 99 || undefined}
                  style={{ ...paint(hue), ...(style as CSSProperties) }}
                  onClick={() => tap(i)}
                  disabled={!!res}
                  aria-label={`${v}${i === g.goal ? ", goal" : ""}${order >= 0 ? `, step ${order}` : ""}`}
                >
                  <span key={isWrong ? wrong.n : 0} className={`${s.v} num`} data-shake={isWrong || undefined}>
                    {v}
                  </span>
                  {isHead && hop !== null && (
                    <span key={`h${steps}`} className={s.hop} aria-hidden>
                      <span />
                    </span>
                  )}
                  {i === g.goal && <Flag className={s.flag} />}
                </button>
              );
            })}
            {shown.slice(1).map((b, i) => {
              const a = shown[i]!;
              return (
                <span key={`${a}-${b}`} className={`${s.sign} num`} style={{ left: `calc(var(--p) * ${(col(a) + col(b)) / 2 + 0.5})`, top: `calc(var(--p) * ${(row(a) + row(b)) / 2 + 0.5})`, ["--order" as string]: i }} aria-hidden>
                  {stepSign(g.cells[a]!, g.cells[b]!)}
                </span>
              );
            })}
          </div>
          {res?.solved && <SolveBurst tone={res.bonus ? "perfect" : "good"} word={res.bonus ? "Shortest way!" : "Across!"} />}
        </div>
        <div className={s.side}>
          <div className={s.facts}>
            <span className={s.fact} data-you data-over={steps > g.shortest || undefined}>
              <b key={steps} className="num">
                {steps}
              </b>
              step{steps === 1 ? "" : "s"}
            </span>
            <span className={s.fact}>
              <b className="num">{g.shortest}</b>
              is the shortest
            </span>
          </div>
          {!res ? (
            <Tools className={s.tools}>
              <Tool
                icon="undo"
                disabled={path.length < 2}
                onClick={() => {
                  walk(path.slice(0, -1), null);
                  sfx.back();
                }}
              >
                Back
              </Tool>
            </Tools>
          ) : (
            <button type="button" className={k.next} onClick={next} ref={focusNoScroll} data-testid="stepping-next">
              {index + 1 < GRIDS ? "Next grid →" : "See results →"}
            </button>
          )}
          <p className={`${k.hint} ${s.hint}`}>Tap a golden stone to go back to it, free.</p>
        </div>
      </div>
    </div>
  );
}
