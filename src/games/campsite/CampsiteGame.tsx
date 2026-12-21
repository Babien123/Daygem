"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { logicKit as k, SolveBurst, SpeedMeter, useAfter, useClock } from "@/games/kit/logic-kit";
import { usePerfectPuzzleRun } from "@/games/kit/logic-run";
import { useGridPaint } from "@/games/kit/logic-paint";
import { namedParts } from "@/games/kit/logic-parts";
import { formatTime, type PuzzleScore } from "@/games/kit/logic-score";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { type Camp, check, createCamps, HINT_COST, hintCell, type Mark, parMs, scoreCamp } from "./logic";
import s from "./Campsite.module.css";

export function CampsiteGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const camps = useMemo(() => createCamps(seed, difficulty), [seed, difficulty]);
  const run = usePerfectPuzzleRun<PuzzleScore>(camps.length, onFinish);
  return (
    <Field
      key={`${seed}:${difficulty}:${run.index}`}
      p={camps[run.index]!}
      round={run.index + 1}
      rounds={camps.length}
      total={run.total}
      result={run.results[run.index]}
      last={run.last}
      onDone={run.record}
      onNext={run.next}
    />
  );
}

export function TreeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <rect x="11" y="17" width="2.4" height="5" rx="0.6" fill="#7a5a3c" />
      <path d="M12 2 L18.5 11 H15.5 L20 17.5 H4 L8.5 11 H5.5 Z" fill="#4f9c6e" stroke="#7fd09c" strokeWidth="0.8" strokeLinejoin="round" />
    </svg>
  );
}
export function TentIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M12 3.5 L21.5 20 H2.5 Z" fill="#f0b45f" stroke="#ffd79a" strokeWidth="0.9" strokeLinejoin="round" />
      <path d="M12 3.5 L12 20 H2.5 Z" fill="#d08a3a" />
      <path d="M12 11 L15 20 H9 Z" fill="#3a2414" />
    </svg>
  );
}

function Field({ p, round, rounds, total, result, last, onDone, onNext }: { p: Camp; round: number; rounds: number; total: number; result?: PuzzleScore; last: boolean; onDone: (r: PuzzleScore) => void; onNext: () => void }) {
  const n = p.size;
  const trees = useMemo(() => new Set(p.trees), [p.trees]);
  const [marks, setMarks] = useState<Mark[]>(() => Array<Mark>(n * n).fill(0));
  const [hints, setHints] = useState(0);
  const [flash, setFlash] = useState<{ cell: number; k: number } | null>(null);
  const done = !!result;
  const clock = useClock(done);
  const canGiveUp = useAfter(90_000);
  const marksRef = useRef(marks);
  const hintsRef = useRef(0);
  const doneRef = useRef(false);
  const boardRef = useRef<HTMLDivElement>(null);

  const commit = (next: Mark[], sound: "tent" | "grass" | "back" | "none" = "none") => {
    if (doneRef.current) return;
    marksRef.current = next;
    setMarks(next);
    const ch = check(p, next);
    if (ch.solved) {
      doneRef.current = true;
      sfx.solved();
      onDone(scoreCamp(p, true, clock.elapsed(), hintsRef.current));
      return;
    }
    if (sound === "tent") (ch.badTents.size ? sfx.thud() : sfx.place());
    else if (sound === "grass") sfx.tap();
    else if (sound === "back") sfx.back();
  };

  const cycle = (cell: number) => {
    if (trees.has(cell) || doneRef.current) return;
    const next = [...marksRef.current];
    const v = next[cell]!;
    next[cell] = ((v + 1) % 3) as Mark;
    commit(next, next[cell] === 1 ? "tent" : next[cell] === 2 ? "grass" : "back");
  };

  const paint = useGridPaint({
    boardRef,
    enabled: !done,
    stateOf: (c) => (trees.has(c) ? "other" : marksRef.current[c] === 0 ? "empty" : marksRef.current[c] === 2 ? "mark" : "other"),
    onTap: cycle,
    onPaint: (cells, mode) => {
      const next = [...marksRef.current];
      cells.forEach((c) => (next[c] = mode === "mark" ? 2 : 0));
      commit(next, mode === "mark" ? "grass" : "back");
    },
  });

  /** Tapping a row or column count fills its empty squares with grass. */
  const fillLine = (cells: number[]) => {
    const next = [...marksRef.current];
    let changed = false;
    cells.forEach((c) => {
      if (!trees.has(c) && next[c] === 0) {
        next[c] = 2;
        changed = true;
      }
    });
    if (changed) commit(next, "grass");
  };

  const hint = () => {
    const cell = hintCell(p, marksRef.current);
    if (cell === null || doneRef.current) return;
    hintsRef.current++;
    setHints(hintsRef.current);
    setFlash({ cell, k: performance.now() });
    sfx.sparkle();
    const next = [...marksRef.current];
    next[cell] = p.tents.includes(cell) ? 1 : 2;
    commit(next);
  };
  const clear = () => {
    commit(Array<Mark>(n * n).fill(0), "back");
  };
  const giveUp = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    const sol = Array<Mark>(n * n).fill(0);
    p.tents.forEach((t) => (sol[t] = 1));
    marksRef.current = sol;
    setMarks(sol);
    onDone(scoreCamp(p, false, clock.elapsed(), hintsRef.current));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (done && e.key === "Enter") onNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, onNext]);

  const ch = check(p, marks);
  const placed = marks.filter((m) => m === 1).length;
  const tone = !result ? undefined : !result.solved ? "miss" : result.mistakes ? "good" : "perfect";
  const rows = Array.from({ length: n }, (_, r) => r);

  return (
    <div className={s.game} data-testid="campsite" data-phase={done ? "done" : "play"}>
      <GameHud
        round={round}
        rounds={rounds}
        label="Field"
        prompt={result ? <PointsLine points={result.points} parts={namedParts(result, ["hint", "hints"])} multiplier={1} silent={result.solved} missText="Gave up · here's the camp" /> : "One tent beside every tree"}
        score={total}
        timer={null}
      />
      <div className={k.stats}>
        <span>
          Time <b className="num">{formatTime(result ? result.ms : clock.shownMs)}</b>
        </span>
        <span data-good={placed === p.tents.length || undefined}>
          Tents <b>{placed}</b>
          <span className={s.of}>/{p.tents.length}</span>
        </span>
        {hints > 0 && (
          <span data-warn>
            Hints <b>{hints}</b>
          </span>
        )}
      </div>
      <SpeedMeter ms={parMs(p)} frozen={done} />
      <div className={s.wrap} style={{ width: "min(100%, 480px, 56dvh)" }}>
        <div
          ref={boardRef}
          className={s.board}
          style={{ gridTemplateColumns: `0.7fr repeat(${n}, 1fr)`, gridTemplateRows: `0.7fr repeat(${n}, 1fr)` }}
          data-testid="campsite-board"
          data-size={n}
          data-solution={p.tents.join(",")}
          data-done={done || undefined}
          data-solved={result?.solved || undefined}
          {...paint}
        >
          <span className={s.corner} aria-hidden />
          {p.colCounts.map((v, c) => (
            <button
              key={`c${c}`}
              type="button"
              className={s.clue}
              data-state={v === 0 && ch.colState[c] === "full" ? undefined : ch.colState[c]}
              disabled={done}
              onClick={() => fillLine(rows.map((r) => r * n + c))}
              aria-label={`Column ${c + 1} needs ${v} tent${v === 1 ? "" : "s"}. Tap to fill its empty squares with grass.`}
            >
              {v}
            </button>
          ))}
          {rows.map((r) => [
            <button
              key={`r${r}`}
              type="button"
              className={s.clue}
              data-state={p.rowCounts[r] === 0 && ch.rowState[r] === "full" ? undefined : ch.rowState[r]}
              disabled={done}
              onClick={() => fillLine(rows.map((c) => r * n + c))}
              aria-label={`Row ${r + 1} needs ${p.rowCounts[r]} tent${p.rowCounts[r] === 1 ? "" : "s"}. Tap to fill its empty squares with grass.`}
            >
              {p.rowCounts[r]}
            </button>,
            ...rows.map((c) => {
              const i = r * n + c;
              const m = marks[i]!;
              const tree = trees.has(i);
              return (
                <button
                  key={flash?.cell === i ? `${i}-${flash.k}` : i}
                  type="button"
                  className={s.cell}
                  data-cell={i}
                  data-tree={tree || undefined}
                  data-mark={tree ? undefined : m}
                  data-bad={ch.badTents.has(i) || undefined}
                  data-flash={flash?.cell === i || undefined}
                  data-dark={(r + c) % 2 === 1 || undefined}
                  style={done ? { animationDelay: `${(r + c) * 35}ms` } : undefined}
                  disabled={done || tree}
                  onClick={(e) => e.detail === 0 && cycle(i)}
                  aria-label={tree ? `Tree, row ${r + 1} column ${c + 1}` : `Row ${r + 1} column ${c + 1}: ${m === 1 ? "tent" : m === 2 ? "grass" : "empty"}`}
                >
                  {tree ? <TreeIcon className={s.tree} /> : m === 1 ? <TentIcon className={s.tent} /> : m === 2 ? <span className={s.grass} /> : null}
                </button>
              );
            }),
          ])}
        </div>
        {tone && <SolveBurst tone={tone} word={tone === "miss" ? "Solution" : "Camp set"} />}
      </div>
      {!done ? (
        <>
          <div className={k.footer}>
            <div className={k.tools}>
              <button type="button" className={k.ghostBtn} onClick={hint} data-testid="campsite-hint">
                Hint −{HINT_COST}
              </button>
              <button type="button" className={k.ghostBtn} onClick={clear} disabled={marks.every((m) => m === 0)}>
                Clear
              </button>
            </div>
            {canGiveUp && (
              <button type="button" className={k.ghostBtn} onClick={giveUp}>
                Give up
              </button>
            )}
          </div>
          <p className={k.hint}>Tap a square for a tent, again for grass, again to clear. Drag to lay grass. Tap a number to grass over the rest of its line. Tents never touch, not even diagonally.</p>
        </>
      ) : (
        <div className={k.footer}>
          <span className={k.note}>{result!.solved ? <>All {p.tents.length} tents pitched in <b>{formatTime(result!.ms)}</b>.</> : "Every tree with its own tent, none touching: the only way."}</span>
          <button type="button" className={k.next} onClick={onNext} ref={focusNoScroll} data-testid="next">
            {last ? "See results" : "Next field"} →
          </button>
        </div>
      )}
    </div>
  );
}
