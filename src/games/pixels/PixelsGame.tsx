"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { logicKit as k, SolveBurst, SpeedMeter, useAfter, useClock, usePuzzleRun } from "@/games/kit/logic-kit";
import { formatTime, type PuzzleScore, scoreParts } from "@/games/kit/logic-score";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { createPuzzles, lineDone, type Mark, MISTAKE_COST, parMs, type Puzzle, scorePixels } from "./logic";
import s from "./Pixels.module.css";

export function PixelsGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const puzzles = useMemo(() => createPuzzles(seed, difficulty), [seed, difficulty]);
  const run = usePuzzleRun<PuzzleScore>(puzzles.length, onFinish);
  return (
    <Board
      key={`${seed}:${difficulty}:${run.index}`}
      p={puzzles[run.index]!}
      round={run.index + 1}
      rounds={puzzles.length}
      total={run.total}
      result={run.results[run.index]}
      last={run.last}
      onDone={run.record}
      onNext={run.next}
    />
  );
}

type Action = "fill" | "x" | "clear";
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function Board({ p, round, rounds, total, result, last, onDone, onNext }: { p: Puzzle; round: number; rounds: number; total: number; result?: PuzzleScore; last: boolean; onDone: (r: PuzzleScore) => void; onNext: () => void }) {
  const n = p.n;
  const [marks, setMarks] = useState<Mark[]>(() => Array(n * n).fill(0));
  const [xMode, setXMode] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [flash, setFlash] = useState<{ cells: Set<number>; k: number } | null>(null);
  const [gaveUp, setGaveUp] = useState(false);
  const done = !!result;
  const clock = useClock(done);
  const canGiveUp = useAfter(75_000);
  const marksRef = useRef(marks);
  const mistakesRef = useRef(0);
  const doneRef = useRef(false);
  const boardRef = useRef<HTMLDivElement>(null);
  const paint = useRef<{ start: number; last: number; action: Action; axis: "row" | "col" | null; count: number } | null>(null);
  const target = useMemo(() => p.cells.reduce((a, b) => a + b, 0), [p]);

  const rowsDone = Array.from({ length: n }, (_, r) => lineDone(p, marks, true, r));
  const colsDone = Array.from({ length: n }, (_, c) => lineDone(p, marks, false, c));
  const filled = marks.filter((m) => m === 1).length;

  const commit = (next: Mark[]) => {
    marksRef.current = next;
    setMarks(next);
  };

  /** Applies the current stroke to one cell. Returns false to stop the stroke (a mistake). */
  const apply = (cell: number, action: Action, next: Mark[], count: number): boolean => {
    const m = next[cell]!;
    if (action === "x") {
      if (m === 0) {
        next[cell] = 2;
        sfx.tap();
      }
      return true;
    }
    if (action === "clear") {
      if (m === 2) {
        next[cell] = 0;
        sfx.back();
      }
      return true;
    }
    if (m !== 0) return true;
    if (p.cells[cell] === 1) {
      next[cell] = 1;
      sfx.select(count);
      // Finished lines cross themselves out.
      const r = Math.floor(cell / n);
      const c = cell % n;
      const lit = new Set<number>();
      if (lineDone(p, next, true, r)) for (let j = 0; j < n; j++) lit.add(r * n + j);
      if (lineDone(p, next, false, c)) for (let j = 0; j < n; j++) lit.add(j * n + c);
      if (lit.size) {
        lit.forEach((i) => {
          if (next[i] === 0) next[i] = 2;
        });
        setFlash({ cells: lit, k: performance.now() });
        sfx.hit(count + 2);
      }
      return true;
    }
    next[cell] = 3;
    mistakesRef.current += 1;
    setMistakes(mistakesRef.current);
    sfx.wrong();
    return false;
  };

  const finishIfSolved = (next: Mark[]) => {
    if (doneRef.current) return;
    if (next.filter((m) => m === 1).length === target) {
      doneRef.current = true;
      sfx.solved();
      onDone(scorePixels(n, true, clock.elapsed(), mistakesRef.current));
    }
  };

  const cellAt = (e: React.PointerEvent) => {
    const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-cell]");
    if (hit && boardRef.current?.contains(hit)) return Number(hit.dataset.cell);
    return null;
  };

  const down = (e: React.PointerEvent) => {
    if (doneRef.current) return;
    const cell = cellAt(e);
    if (cell === null) return;
    e.preventDefault();
    boardRef.current?.setPointerCapture?.(e.pointerId);
    const m = marksRef.current[cell]!;
    const wantX = xMode || e.button === 2;
    const action: Action = wantX ? (m === 2 ? "clear" : "x") : "fill";
    paint.current = { start: cell, last: cell, action, axis: null, count: 0 };
    const next = [...marksRef.current];
    const ok = apply(cell, action, next, 0);
    if (!ok) paint.current = null;
    commit(next);
    finishIfSolved(next);
  };

  const move = (e: React.PointerEvent) => {
    const pt = paint.current;
    if (!pt || doneRef.current) return;
    let cell = cellAt(e);
    if (cell === null || cell === pt.last) return;
    const sr = Math.floor(pt.start / n);
    const sc = pt.start % n;
    if (!pt.axis) {
      if (Math.floor(cell / n) === sr) pt.axis = "row";
      else if (cell % n === sc) pt.axis = "col";
      else return;
    }
    // Keep the stroke on its line, and fill every cell passed over (fast drags skip some).
    cell = pt.axis === "row" ? sr * n + (cell % n) : Math.floor(cell / n) * n + sc;
    const step = pt.axis === "row" ? 1 : n;
    const dir = Math.sign(cell - pt.last) * step;
    if (!dir) return;
    const next = [...marksRef.current];
    for (let i = pt.last + dir; ; i += dir) {
      pt.count++;
      if (!apply(i, pt.action, next, pt.count)) {
        paint.current = null;
        break;
      }
      if (i === cell) break;
    }
    pt.last = cell;
    commit(next);
    finishIfSolved(next);
  };

  const up = () => {
    paint.current = null;
  };

  const keyTap = (cell: number) => {
    if (doneRef.current) return;
    const next = [...marksRef.current];
    const m = next[cell]!;
    apply(cell, xMode ? (m === 2 ? "clear" : "x") : "fill", next, 0);
    commit(next);
    finishIfSolved(next);
  };

  const giveUp = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setGaveUp(true);
    commit(p.cells.map((v, i) => (v ? 1 : marksRef.current[i] === 3 ? 3 : 2)) as Mark[]);
    onDone(scorePixels(n, false, clock.elapsed(), mistakesRef.current));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (done && e.key === "Enter") onNext();
      if (!done && (e.key === "x" || e.key === "X")) setXMode((v) => !v);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, onNext]);

  const maxRow = Math.max(1, ...p.rows.map((r) => r.length));
  const maxCol = Math.max(1, ...p.cols.map((c) => c.length));
  const tone = !result ? undefined : !result.solved ? "miss" : mistakes === 0 ? "perfect" : "good";
  const word = tone === "miss" ? "Solution" : p.name ? `${cap(p.name)}!` : tone === "perfect" ? "Flawless" : "Solved";

  return (
    <div className={s.game}>
      <GameHud
        round={round}
        rounds={rounds}
        label="Board"
        prompt={
          result ? (
            <PointsLine points={result.points} parts={scoreParts(result)} multiplier={1} silent={result.solved} missText="Gave up · here's the picture" />
          ) : (
            "Fill the pixels the numbers describe"
          )
        }
        score={total}
        timer={null}
      />
      <div className={k.stats}>
        <span>
          Time <b className="num">{formatTime(result ? result.ms : clock.shownMs)}</b>
        </span>
        <span data-bad={mistakes > 0 || undefined}>
          Mistakes <b data-testid="pixels-mistakes">{mistakes}</b>
        </span>
        <span data-good={filled === target || undefined}>
          Pixels <b>{filled}</b>
          <span className={s.of}>/{target}</span>
        </span>
      </div>
      <SpeedMeter ms={parMs(n)} frozen={done} />
      <div className={s.wrap} style={{ ["--pic" as string]: p.color }}>
        <div
          ref={boardRef}
          className={s.board}
          data-testid="pixels-board"
          data-size={n}
          data-solution={p.cells.join("")}
          data-done={done || undefined}
          data-solved={result?.solved || undefined}
          style={{ gridTemplateColumns: `minmax(${maxRow * 0.95 + 0.6}em, auto) repeat(${n}, minmax(0, 1fr))`, gridTemplateRows: `minmax(${maxCol * 1.05 + 0.4}em, auto) repeat(${n}, minmax(0, 1fr))` }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onContextMenu={(e) => e.preventDefault()}
        >
          <span className={s.corner} />
          {p.cols.map((runs, c) => (
            <span key={`c${c}`} className={s.colClue} data-done={colsDone[c] || undefined}>
              {(runs.length ? runs : [0]).map((v, j) => (
                <span key={j}>{v}</span>
              ))}
            </span>
          ))}
          {Array.from({ length: n }, (_, r) => [
            <span key={`r${r}`} className={s.rowClue} data-done={rowsDone[r] || undefined}>
              {(p.rows[r]!.length ? p.rows[r]! : [0]).map((v, j) => (
                <span key={j}>{v}</span>
              ))}
            </span>,
            ...Array.from({ length: n }, (_, c) => {
              const i = r * n + c;
              const m = marks[i]!;
              const lit = flash?.cells.has(i);
              return (
                <button
                  key={lit ? `${i}-${flash!.k}` : i}
                  type="button"
                  tabIndex={done ? -1 : 0}
                  className={s.cell}
                  data-cell={i}
                  data-mark={m}
                  data-flash={lit || undefined}
                  data-revealed={(gaveUp && m === 1) || undefined}
                  data-edge-r={c % 5 === 4 && c < n - 1 ? true : undefined}
                  data-edge-b={r % 5 === 4 && r < n - 1 ? true : undefined}
                  style={{ animationDelay: done ? `${(r + c) * 28}ms` : undefined }}
                  onClick={(e) => e.detail === 0 && keyTap(i)}
                  aria-label={`Row ${r + 1} column ${c + 1}, ${m === 1 ? "filled" : m === 2 || m === 3 ? "crossed" : "blank"}`}
                >
                  {(m === 2 || m === 3) && <span className={s.x}>✕</span>}
                </button>
              );
            }),
          ])}
        </div>
        {tone && <SolveBurst tone={tone} word={word} />}
      </div>
      {!done ? (
        <>
          <div className={s.modes} role="group" aria-label="Tool">
            <button type="button" className={s.mode} aria-pressed={!xMode} onClick={() => setXMode(false)}>
              <span className={s.swatch} /> Fill
            </button>
            <button type="button" className={s.mode} aria-pressed={xMode} onClick={() => setXMode(true)}>
              <span className={s.xIcon}>✕</span> Mark empty
            </button>
          </div>
          <div className={k.footer}>
            <span className={k.note}>
              Drag to paint a line. Wrong fills cost {MISTAKE_COST}.<span className={k.keys}> Right-click or X marks empty.</span>
            </span>
            {canGiveUp && (
              <button type="button" className={k.ghostBtn} onClick={giveUp}>
                Give up
              </button>
            )}
          </div>
        </>
      ) : (
        <div className={k.footer}>
          <span className={k.note}>
            {result!.solved ? (
              <>
                {p.name ? (
                  <>
                    It&apos;s <b>{p.name}</b>!{" "}
                  </>
                ) : null}
                Painted in <b>{formatTime(result!.ms)}</b>
                {mistakes === 0 ? ", no mistakes." : `, ${mistakes} mistake${mistakes === 1 ? "" : "s"}.`}
              </>
            ) : (
              <>It was {p.name ? <b>{p.name}</b> : "this little critter"}.</>
            )}
          </span>
          <button type="button" className={k.next} onClick={onNext} autoFocus>
            {last ? "See results" : "Next board"} →
          </button>
        </div>
      )}
    </div>
  );
}
