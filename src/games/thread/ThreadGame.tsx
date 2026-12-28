"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { logicKit as lk, SolveBurst, SpeedClock, useAfter, useElapsed, usePuzzleRun, useSteady } from "@/games/kit/logic-kit";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import k from "@/games/kit/Stage.module.css";
import { Tool, Tools } from "@/games/kit/Tools";
import { White } from "@/games/kit/White";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { adjacent, canExtend, createPuzzles, parMs, type Puzzle, rc, type Solve, scoreSolve, solved } from "./logic";
import s from "./Thread.module.css";

const SKIP_AFTER_MS = 45_000;

/** The way of the thread as an SVG path, soft round every corner. */
function soft(points: readonly (readonly [number, number])[]): string {
  return points
    .map(([x, y], i) => {
      const a = points[i - 1];
      const b = points[i + 1];
      if (!a) return `M${x},${y}`;
      if (!b || a[0] === b[0] || a[1] === b[1]) return `L${x},${y}`;
      const toward = ([u, v]: readonly [number, number]) => `${(x + (u - x) * 0.46).toFixed(3)},${(y + (v - y) * 0.46).toFixed(3)}`;
      return `L${toward(a)}Q${x},${y} ${toward(b)}`;
    })
    .join("");
}

export function ThreadGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const puzzles = useMemo(() => createPuzzles(seed, difficulty), [seed, difficulty]);
  const run = usePuzzleRun<Solve>(puzzles.length, onFinish);
  return (
    <Board
      key={`${seed}:${difficulty}:${run.index}`}
      p={puzzles[run.index]!}
      round={run.index + 1}
      rounds={puzzles.length}
      total={run.total}
      wins={run.wins}
      result={run.results[run.index]}
      last={run.last}
      onDone={run.record}
      onNext={run.next}
    />
  );
}

function Board({ p, round, rounds, total, wins, result, last, onDone, onNext }: { p: Puzzle; round: number; rounds: number; total: number; wins: boolean[]; result?: Solve; last: boolean; onDone: (r: Solve) => void; onNext: () => void }) {
  const n = p.size;
  const [path, setPath] = useState<number[]>([]);
  const [bump, setBump] = useState<{ cell: number; k: number } | null>(null);
  const pathRef = useRef<number[]>([]);
  const dragging = useRef(false);
  const doneRef = useRef(false);
  const boardRef = useRef<HTMLDivElement>(null);
  const elapsed = useElapsed();
  const canSkip = useAfter(SKIP_AFTER_MS);
  const phase = !result ? "play" : result.ms === null ? "skipped" : "solved";
  const side = useSteady(!!result);

  const commit = (next: number[]) => {
    if (next.length > pathRef.current.length) sfx.select(next.length);
    else if (next.length < pathRef.current.length) sfx.back();
    pathRef.current = next;
    setPath(next);
    if (solved(p, next)) {
      doneRef.current = true;
      dragging.current = false;
      onDone(scoreSolve(n, elapsed()));
    }
  };

  const cellAt = (e: React.PointerEvent): number | null => {
    const rect = boardRef.current!.getBoundingClientRect();
    const c = Math.floor(((e.clientX - rect.left) / rect.width) * n);
    const r = Math.floor(((e.clientY - rect.top) / rect.height) * n);
    if (r < 0 || c < 0 || r >= n || c >= n) return null;
    return r * n + c;
  };
  const refuse = (cell: number) => setBump({ cell, k: performance.now() });

  /** Move the path end toward `cell`, one orthogonal step at a time. */
  const goTo = (cell: number) => {
    let cur = [...pathRef.current];
    for (let guard = 0; guard < 20; guard++) {
      const end = cur[cur.length - 1];
      if (end === undefined || end === cell) break;
      // Stepping back onto the previous cell retracts.
      const idx = cur.indexOf(cell);
      if (idx >= 0) {
        cur = cur.slice(0, idx + 1);
        break;
      }
      const [er, ec] = rc(end, n);
      const [tr, tc] = rc(cell, n);
      const step = Math.abs(tr - er) >= Math.abs(tc - ec) ? end + Math.sign(tr - er) * n : end + Math.sign(tc - ec);
      if (!canExtend(p, cur, step)) {
        if (p.numbers.has(step) || cur.includes(step)) refuse(step);
        break;
      }
      cur.push(step);
    }
    if (cur.join() !== pathRef.current.join()) commit(cur);
  };

  const down = (e: React.PointerEvent) => {
    if (doneRef.current) return;
    e.preventDefault();
    boardRef.current?.setPointerCapture?.(e.pointerId);
    const cell = cellAt(e);
    if (cell === null) return;
    const cur = pathRef.current;
    const idx = cur.indexOf(cell);
    if (idx >= 0) {
      // Grab the path anywhere: cut it back to here.
      commit(cur.slice(0, idx + 1));
    } else if (p.numbers.get(cell) === 1) {
      commit([cell]);
    } else if (cur.length && adjacent(cur[cur.length - 1]!, cell, n)) {
      goTo(cell);
    } else {
      refuse(cell);
      return;
    }
    dragging.current = true;
  };
  const move = (e: React.PointerEvent) => {
    if (!dragging.current || doneRef.current) return;
    const cell = cellAt(e);
    if (cell !== null && cell !== pathRef.current[pathRef.current.length - 1]) goTo(cell);
  };
  const up = () => {
    dragging.current = false;
  };

  const skip = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    pathRef.current = p.solution;
    setPath(p.solution);
    onDone(scoreSolve(n, null));
  };

  useEffect(() => {
    if (!bump) return;
    const id = window.setTimeout(() => setBump(null), 420);
    return () => window.clearTimeout(id);
  }, [bump]);

  const reached = path.reduce((m, c) => Math.max(m, p.numbers.get(c) ?? 0), 0);
  const order = new Map(path.map((c, i) => [c, i]));
  const at = (cell: number) => {
    const [r, c] = rc(cell, n);
    return [c + 0.5, r + 0.5] as const;
  };
  const thread = soft(path.map(at));
  const tip = path.length ? at(path[path.length - 1]!) : null;

  return (
    <div className={s.game}>
      <GameHud
        round={round}
        rounds={rounds}
        label="Puzzle"
        prompt={
          phase === "solved" ? (
            <PointsLine points={result!.points} parts={["200 solved", `${result!.points - 200} speed`]} multiplier={1} />
          ) : phase === "skipped" ? (
            <Miss>Skipped · here&apos;s one solution</Miss>
          ) : (
            "One thread through every square"
          )
        }
        score={total}
        wins={wins}
      />
      <div className={k.duo}>
        <div className={k.fit}>
          <div className={`${k.stage} ${s.stage}`} data-solved={phase === "solved" || undefined}>
            <div ref={boardRef} className={s.board} style={{ ["--n" as string]: n }} data-testid="thread-board" data-phase={phase} data-size={n} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
              {Array.from({ length: n * n }, (_, cell) => (
                <div key={cell} className={s.cell} data-on={order.has(cell)} data-bump={bump?.cell === cell} data-cell={cell} style={{ ["--at" as string]: `${(order.get(cell) ?? 0) * 22}ms` }} />
              ))}
              <svg className={s.lines} viewBox={`0 0 ${n} ${n}`} data-phase={phase} aria-hidden>
                <defs>
                  <linearGradient id="thread-cord" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={n}>
                    <stop offset="0" stopColor="#ffb648" />
                    <stop offset="0.5" stopColor="#ff7a4e" />
                    <stop offset="1" stopColor="#ff4f9e" />
                  </linearGradient>
                </defs>
                {path.length > 1 && (
                  <>
                    <path d={thread} className={s.shade} />
                    <path d={thread} className={s.glow} />
                    <path d={thread} className={s.cord} />
                    <path d={thread} className={s.gleam} />
                  </>
                )}
              </svg>
              {tip && phase === "play" && (
                <span className={s.tip} style={{ translate: `calc(var(--cell) * ${tip[0] - 0.5}) calc(var(--cell) * ${tip[1] - 0.5})` }} aria-hidden>
                  <span>
                    <White />
                  </span>
                </span>
              )}
              {[...p.numbers.entries()].map(([cell, num]) => {
                const [x, y] = at(cell);
                return (
                  <span
                    key={cell}
                    className={s.num}
                    data-done={num <= reached}
                    data-next={num === reached + 1 && phase === "play"}
                    data-bump={bump?.cell === cell || undefined}
                    style={{ left: `${(x / n) * 100}%`, top: `${(y / n) * 100}%`, ["--at" as string]: `${(order.get(cell) ?? 0) * 22}ms` }}
                    data-testid={`thread-num-${num}`}
                    data-cell={cell}
                  >
                    {num}
                  </span>
                );
              })}
            </div>
            {result && <SolveBurst tone={phase === "solved" ? "good" : "miss"} word={phase === "solved" ? "Threaded" : "One way"} />}
          </div>
        </div>
        <div className={lk.side} ref={side}>
          <div className={lk.facts}>
            <span className={lk.fact} data-good={phase === "solved" || undefined}>
              <span className={lk.bar} aria-hidden>
                <span style={{ transform: `scaleX(${path.length / (n * n)})` }} />
              </span>
              <span className={s.count}>
                {path.length}/{n * n} cells
              </span>
              {phase === "play" && (
                <span className={s.to}>
                  next <b key={reached}>{Math.min(reached + 1, p.last)}</b>
                </span>
              )}
            </span>
          </div>
          <SpeedClock ms={parMs(n)} elapsed={elapsed} stoppedAt={result ? (result.ms ?? elapsed()) : undefined} lost={phase === "skipped"} />
          {!result ? (
            <>
              <Tools>
                <Tool icon="undo" onClick={() => commit(pathRef.current.slice(0, -1))} disabled={!path.length}>
                  Undo
                </Tool>
                <Tool icon="reset" onClick={() => commit([])} disabled={!path.length}>
                  Start over
                </Tool>
                {canSkip && (
                  <Tool icon="skip" onClick={skip}>
                    Skip
                  </Tool>
                )}
              </Tools>
              <p className={k.hint}>Start on 1 and drag through every square, taking the numbers in order. Drag back to undo.</p>
            </>
          ) : (
            <div className={lk.after}>
              <p className={lk.told}>{result.ms !== null ? `All ${n * n} squares on one thread in ${(result.ms / 1000).toFixed(1)} s.` : "Every square, numbers in order: one way to do it."}</p>
              <button type="button" className={k.next} onClick={onNext} ref={focusNoScroll}>
                {last ? "See results" : "Next puzzle"} →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
