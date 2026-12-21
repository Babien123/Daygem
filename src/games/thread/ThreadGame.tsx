"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, scrollGameIntoView, focusNoScroll } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { adjacent, canExtend, createPuzzles, parMs, rc, type Solve, scoreSolve, solved } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Thread.module.css";

type Phase = "play" | "solved" | "skipped";
const SKIP_AFTER_MS = 45_000;

export function ThreadGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const puzzles = useMemo(() => createPuzzles(seed, difficulty), [seed, difficulty]);
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<Phase>("play");
  const [path, setPath] = useState<number[]>([]);
  const [results, setResults] = useState<Solve[]>([]);
  const [canSkip, setCanSkip] = useState(false);
  const [bump, setBump] = useState<number | null>(null);
  const resultsRef = useRef<Solve[]>([]);
  const pathRef = useRef<number[]>([]);
  const dragging = useRef(false);
  const boardRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const roundStart = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const p = puzzles[round]!;
  const last = round === puzzles.length - 1;
  const n = p.size;

  useEffect(() => {
    if (round === 0) gameStart.current = performance.now();
    roundStart.current = performance.now();
    pathRef.current = [];
    setPath([]);
    setPhase("play");
    setCanSkip(false);
    const id = window.setTimeout(() => setCanSkip(true), SKIP_AFTER_MS);
    return () => window.clearTimeout(id);
  }, [round]);

  const commit = (next: number[]) => {
    if (next.length > pathRef.current.length) sfx.select(next.length);
    else if (next.length < pathRef.current.length) sfx.back();
    pathRef.current = next;
    setPath(next);
    if (solved(p, next)) {
      const r = scoreSolve(n, performance.now() - roundStart.current);
      resultsRef.current = [...resultsRef.current, r];
      setResults(resultsRef.current);
      setPhase("solved");
      dragging.current = false;
    }
  };

  const cellAt = (e: React.PointerEvent): number | null => {
    const rect = boardRef.current!.getBoundingClientRect();
    const c = Math.floor(((e.clientX - rect.left) / rect.width) * n);
    const r = Math.floor(((e.clientY - rect.top) / rect.height) * n);
    if (r < 0 || c < 0 || r >= n || c >= n) return null;
    return r * n + c;
  };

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
        if (p.numbers.has(step) || cur.includes(step)) setBump(step);
        break;
      }
      cur.push(step);
    }
    if (cur.join() !== pathRef.current.join()) commit(cur);
  };

  const down = (e: React.PointerEvent) => {
    if (phase !== "play") return;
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
      setBump(cell);
      return;
    }
    dragging.current = true;
  };

  const move = (e: React.PointerEvent) => {
    if (!dragging.current || phase !== "play") return;
    const cell = cellAt(e);
    if (cell !== null && cell !== pathRef.current[pathRef.current.length - 1]) goTo(cell);
  };

  const up = () => {
    dragging.current = false;
  };

  useEffect(() => {
    if (bump === null) return;
    const id = window.setTimeout(() => setBump(null), 320);
    return () => window.clearTimeout(id);
  }, [bump]);

  const next = useCallback(() => {
    if (last) {
      if (finished.current) return;
      finished.current = true;
      const all = resultsRef.current;
      onFinish({
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
      return;
    }
    setRound((r) => r + 1);
    scrollGameIntoView(rootRef.current);
  }, [last, onFinish]);

  const skip = () => {
    if (phase !== "play") return;
    resultsRef.current = [...resultsRef.current, scoreSolve(n, null)];
    setResults(resultsRef.current);
    setPhase("skipped");
    pathRef.current = p.solution;
    setPath(p.solution);
  };

  const reached = path.reduce((m, c) => Math.max(m, p.numbers.get(c) ?? 0), 0);
  const res = results[round];
  const centre = (cell: number) => {
    const [r, c] = rc(cell, n);
    return `${((c + 0.5) / n) * 100},${((r + 0.5) / n) * 100}`;
  };

  return (
    <div className={s.game} ref={rootRef}>
      <GameHud
        round={round + 1}
        rounds={puzzles.length}
        label="Puzzle"
        prompt={
          phase === "solved" ? (
            <PointsLine points={res?.points ?? 0} parts={["200 solved", `${(res?.points ?? 200) - 200} speed`]} multiplier={1} />
          ) : phase === "skipped" ? (
            <>
              <MissSound />
              Skipped · here's one solution
            </>
          ) : (
            <>
              {path.length}/{n * n} cells · next <b>{Math.min(reached + 1, p.last)}</b>
            </>
          )
        }
        score={sumPoints(results)}
        timer={phase === "play" ? { key: `t${round}`, ms: parMs(n), tone: "neutral" } : null}
      />
      <div
        ref={boardRef}
        className={s.board}
        data-testid="thread-board"
        data-phase={phase}
        data-size={n}
        style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        key={`b${round}`}
      >
        {Array.from({ length: n * n }, (_, cell) => (
          <div key={cell} className={s.cell} data-on={path.includes(cell)} data-bump={bump === cell} data-cell={cell} />
        ))}
        <svg className={s.lines} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          {path.length > 1 && <polyline points={path.map(centre).join(" ")} className={s.path} style={{ strokeWidth: 42 / n }} />}
        </svg>
        {[...p.numbers.entries()].map(([cell, num]) => {
          const [r, c] = rc(cell, n);
          return (
            <span
              key={cell}
              className={s.num}
              data-done={num <= reached}
              data-next={num === reached + 1 && phase === "play"}
              style={{ left: `${((c + 0.5) / n) * 100}%`, top: `${((r + 0.5) / n) * 100}%`, width: `${62 / n}%` }}
              data-testid={`thread-num-${num}`}
              data-cell={cell}
            >
              {num}
            </span>
          );
        })}
      </div>
      <div className={s.footer}>
        <span className={s.meta}>
          {phase === "play" ? "Start on 1. Drag through every cell, hitting the numbers in order. Drag back to undo." : res?.ms ? `Solved in ${(res.ms / 1000).toFixed(1)} s` : ""}
        </span>
        {phase === "play" && canSkip && (
          <button type="button" className={s.ghostBtn} onClick={skip}>
            Skip (0 points)
          </button>
        )}
        {phase !== "play" && (
          <button type="button" className={s.next} onClick={next} ref={focusNoScroll}>
            {last ? "See results" : "Next puzzle"} →
          </button>
        )}
      </div>
    </div>
  );
}
