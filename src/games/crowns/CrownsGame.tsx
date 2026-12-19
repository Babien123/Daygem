"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { conflicts, createPuzzles, type Mark, parMs, scoreSolve, type Solve, solved } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Crowns.module.css";

type Phase = "play" | "solved" | "skipped";
const SKIP_AFTER_MS = 60_000;
const REGION_COLORS = ["#b9a7f5", "#f2b07a", "#8fd0c7", "#f0d77a", "#9fc0f2", "#f2a0b4", "#a9d98c", "#d4b48c", "#d7a6e6"];

export function CrownsGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const puzzles = useMemo(() => createPuzzles(seed, difficulty), [seed, difficulty]);
  const [round, setRound] = useState(0);
  const p = puzzles[round]!;
  const n = p.size;
  const [marks, setMarks] = useState<Mark[]>(() => Array(n * n).fill(0));
  const [phase, setPhase] = useState<Phase>("play");
  const [results, setResults] = useState<Solve[]>([]);
  const [canSkip, setCanSkip] = useState(false);
  const resultsRef = useRef<Solve[]>([]);
  const marksRef = useRef<Mark[]>(marks);
  const paint = useRef<{ start: number; moved: boolean } | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const roundStart = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    if (round === 0) gameStart.current = performance.now();
    roundStart.current = performance.now();
    const fresh = Array<Mark>(puzzles[round]!.size ** 2).fill(0);
    marksRef.current = fresh;
    setMarks(fresh);
    setPhase("play");
    setCanSkip(false);
    const id = window.setTimeout(() => setCanSkip(true), SKIP_AFTER_MS);
    return () => window.clearTimeout(id);
  }, [round, puzzles]);

  const commit = (next: Mark[]) => {
    const was = marksRef.current;
    const crowns = (m: readonly Mark[]) => m.filter((x) => x === 2).length;
    const filled = (m: readonly Mark[]) => m.filter((x) => x !== 0).length;
    if (crowns(next) > crowns(was)) sfx.place();
    else if (filled(next) > filled(was)) sfx.tap();
    else if (filled(next) < filled(was)) sfx.back();
    marksRef.current = next;
    setMarks(next);
    if (solved(p, next)) {
      const r = scoreSolve(n, performance.now() - roundStart.current);
      resultsRef.current = [...resultsRef.current, r];
      setResults(resultsRef.current);
      setPhase("solved");
    }
  };

  const cellAt = (e: React.PointerEvent) => {
    // Hit-test the real cell under the pointer (pointer capture retargets events to the board).
    const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-cell]");
    if (hit && boardRef.current?.contains(hit)) return Number(hit.dataset.cell);
    return null;
  };

  const down = (e: React.PointerEvent) => {
    if (phase !== "play") return;
    const cell = cellAt(e);
    if (cell === null) return;
    e.preventDefault();
    boardRef.current?.setPointerCapture?.(e.pointerId);
    paint.current = { start: cell, moved: false };
  };
  const move = (e: React.PointerEvent) => {
    const pt = paint.current;
    if (!pt || phase !== "play") return;
    const cell = cellAt(e);
    if (cell === null || (cell === pt.start && !pt.moved)) return;
    // Dragging paints crosses on empty cells (the start cell included).
    const next = [...marksRef.current];
    if (!pt.moved && next[pt.start] === 0) next[pt.start] = 1;
    if (next[cell] === 0) next[cell] = 1;
    pt.moved = true;
    commit(next);
  };
  const up = () => {
    const pt = paint.current;
    paint.current = null;
    if (!pt || pt.moved || phase !== "play") return;
    // A tap cycles: empty → cross → crown → empty.
    const next = [...marksRef.current];
    next[pt.start] = ((next[pt.start]! + 1) % 3) as Mark;
    commit(next);
  };

  const next = useCallback(() => {
    if (round + 1 < puzzles.length) setRound(round + 1);
    else if (!finished.current) {
      finished.current = true;
      const all = resultsRef.current;
      onFinish({
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }
  }, [round, puzzles.length, onFinish]);

  const skip = () => {
    if (phase !== "play") return;
    resultsRef.current = [...resultsRef.current, scoreSolve(n, null)];
    setResults(resultsRef.current);
    const sol = Array<Mark>(n * n).fill(0);
    p.solution.forEach((c, r) => (sol[r * n + c] = 2));
    marksRef.current = sol;
    setMarks(sol);
    setPhase("skipped");
  };

  const bad = conflicts(p, marks);
  const crowns = marks.filter((m) => m === 2).length;
  const res = results[round];
  const border = (cell: number, dr: number, dc: number) => {
    const r = Math.floor(cell / n) + dr;
    const c = (cell % n) + dc;
    if (r < 0 || c < 0 || r >= n || c >= n) return true;
    return p.regions[r * n + c] !== p.regions[cell];
  };

  return (
    <div className={s.game}>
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
              Skipped · here's the solution
            </>
          ) : (
            <>
              {crowns}/{n} crowns placed
            </>
          )
        }
        score={sumPoints(results)}
        timer={phase === "play" ? { key: `t${round}`, ms: parMs(n) } : null}
      />
      <div
        ref={boardRef}
        className={s.board}
        style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${n}, minmax(0, 1fr))` }}
        data-phase={phase}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => (paint.current = null)}
        data-testid="crowns-board"
        data-size={n}
        key={`b${round}`}
      >
        {marks.map((m, cell) => (
          <div
            key={cell}
            className={s.cell}
            data-cell={cell}
            data-region={p.regions[cell]}
            data-mark={m}
            data-bad={bad.has(cell) || undefined}
            style={{
              background: REGION_COLORS[p.regions[cell]! % REGION_COLORS.length],
              borderTopWidth: border(cell, -1, 0) ? 2 : 0,
              borderLeftWidth: border(cell, 0, -1) ? 2 : 0,
              borderRightWidth: border(cell, 0, 1) ? 2 : 0,
              borderBottomWidth: border(cell, 1, 0) ? 2 : 0,
              animationDelay: phase === "solved" ? `${(Math.floor(cell / n) + (cell % n)) * 40}ms` : undefined,
            }}
          >
            {m === 1 && <span className={s.cross}>✕</span>}
            {m === 2 && (
              <svg viewBox="0 0 24 24" className={s.crown} aria-label="Crown">
                <path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5L3 8z" />
              </svg>
            )}
          </div>
        ))}
      </div>
      <div className={s.footer}>
        <span className={s.meta}>{phase === "play" ? "Tap once for ✕, twice for a crown. Drag to cross out cells. One crown per row, column and colour; crowns can't touch." : res?.ms ? `Solved in ${(res.ms / 1000).toFixed(1)} s` : ""}</span>
        {phase === "play" && canSkip && (
          <button type="button" className={s.ghostBtn} onClick={skip}>
            Skip (0 points)
          </button>
        )}
        {phase !== "play" && (
          <button type="button" className={s.next} onClick={next} ref={focusNoScroll}>
            {round + 1 < puzzles.length ? "Next puzzle" : "See results"} →
          </button>
        )}
      </div>
    </div>
  );
}
