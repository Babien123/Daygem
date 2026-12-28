"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { logicKit as lk, SolveBurst, SpeedClock, useAfter, useElapsed, useSteady } from "@/games/kit/logic-kit";
import { usePerfectPuzzleRun } from "@/games/kit/logic-run";
import { useGridPaint } from "@/games/kit/logic-paint";
import { namedParts } from "@/games/kit/logic-parts";
import { formatTime, type PuzzleScore } from "@/games/kit/logic-score";
import k from "@/games/kit/Stage.module.css";
import { Tool, Tools } from "@/games/kit/Tools";
import { White } from "@/games/kit/White";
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
      wins={run.wins}
      result={run.results[run.index]}
      last={run.last}
      onDone={run.record}
      onNext={run.next}
    />
  );
}

/** A pine, lit from the left like everything on the cover. */
function Tree() {
  return (
    <svg viewBox="0 0 48 48" className={s.tree} aria-hidden>
      <ellipse cx="25" cy="42.5" rx="14.5" ry="3.8" fill="#04382a" opacity="0.42" />
      <rect x="21" y="34" width="6" height="9" rx="1.6" fill="#a4642e" />
      <path d="M24 34h3v9h-3z" fill="#6a3a18" />
      {[
        [18, 38, 15.5],
        [9.5, 28.5, 12],
        [2, 18.5, 8.4],
      ].map(([top, foot, w], i) => (
        <g key={i}>
          <path d={`M24 ${top}L${24 + w!} ${foot}Q24 ${foot! + 4.4} ${24 - w!} ${foot}Z`} fill={["#08714f", "#0c8a60", "#14a575"][i]} />
          <path d={`M24 ${top}L${24 + w!} ${foot}Q${24 + w! / 2} ${foot! + 3} ${25.5} ${foot! + 2.2}Z`} fill="#043d2e" opacity="0.42" />
          <path d={`M23.4 ${top! + 1.4}L${24 - w! + 1.2} ${foot! - 0.4}`} stroke="#d4ffe6" strokeWidth="1.7" strokeLinecap="round" fill="none" opacity="0.85" />
        </g>
      ))}
    </svg>
  );
}
/** A tent with a lamp on inside. */
function Tent() {
  return (
    <svg viewBox="0 0 48 48" className={s.tent} aria-hidden>
      <ellipse cx="25" cy="41" rx="21" ry="4.4" fill="#5a2606" opacity="0.4" />
      <path d="M20 8.5 30 6l15.5 28.5L37 41Z" fill="#c4470f" />
      <path d="M30 6l15.5 28.5-4 3L26 7Z" fill="#8f2f0a" opacity="0.55" />
      <path d="M20 8.5 37 41H3Z" fill="#ff8f2e" />
      <path d="M20 8.5 37 41H25Z" fill="#ec6a1a" opacity="0.7" />
      <path d="M20 19 29 41H11.5Z" fill="#ffe58a" />
      <path d="M20 26.5 25.5 41H14.800Z" fill="#fffbe0" />
      <path d="M20 8.5 30 6M20 8.5 3.600 40" stroke="#ffe7b4" strokeWidth="1.7" strokeLinecap="round" fill="none" />
    </svg>
  );
}
/** Grass: no tent here. */
function Tuft() {
  return (
    <svg viewBox="0 0 48 48" className={s.tuft} aria-hidden>
      <path d="M14 34q0-8-5-13M19 34q1-11-1-18M24 34q0-9 5-15M29 34q2-7 8-11M34 34q1-4 5-6" />
    </svg>
  );
}

function Field({ p, round, rounds, total, wins, result, last, onDone, onNext }: { p: Camp; round: number; rounds: number; total: number; wins: boolean[]; result?: PuzzleScore; last: boolean; onDone: (r: PuzzleScore) => void; onNext: () => void }) {
  const n = p.size;
  const trees = useMemo(() => new Set(p.trees), [p.trees]);
  const [marks, setMarks] = useState<Mark[]>(() => Array<Mark>(n * n).fill(0));
  const [flash, setFlash] = useState<{ cell: number; k: number } | null>(null);
  const done = !!result;
  const side = useSteady(done);
  const elapsed = useElapsed();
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
      onDone(scoreCamp(p, true, elapsed(), hintsRef.current));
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
    onDone(scoreCamp(p, false, elapsed(), hintsRef.current));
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
        wins={wins}
      />
      <div className={k.duo}>
        <div className={k.fit}>
          <div className={`${k.stage} ${s.field}`} data-solved={result?.solved || undefined}>
            <div
              ref={boardRef}
              className={s.board}
              style={{ ["--n" as string]: n }}
              data-testid="campsite-board"
              data-size={n}
              data-solution={p.tents.join(",")}
              data-done={done || undefined}
              data-solved={result?.solved || undefined}
              {...paint}
            >
              <White className={s.moon} />
              {p.colCounts.map((v, c) => (
                <button
                  key={`c${c}`}
                  type="button"
                  className={s.clue}
                  data-state={v === 0 && ch.colState[c] === "full" ? "none" : ch.colState[c]}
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
                  data-state={p.rowCounts[r] === 0 && ch.rowState[r] === "full" ? "none" : ch.rowState[r]}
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
                      style={done ? { ["--at" as string]: `${(r + c) * 40}ms` } : undefined}
                      disabled={done || tree}
                      onClick={(e) => e.detail === 0 && cycle(i)}
                      aria-label={tree ? `Tree, row ${r + 1} column ${c + 1}` : `Row ${r + 1} column ${c + 1}: ${m === 1 ? "tent" : m === 2 ? "grass" : "empty"}`}
                    >
                      {tree ? <Tree /> : m === 1 ? <Tent /> : m === 2 ? <Tuft /> : null}
                    </button>
                  );
                }),
              ])}
            </div>
            {tone && <SolveBurst tone={tone} word={tone === "miss" ? "Solution" : "Camp set"} />}
          </div>
        </div>
        <div className={lk.side} ref={side}>
          <div className={lk.facts}>
            <span className={lk.fact} data-good={(placed === p.tents.length && !ch.badTents.size) || undefined}>
              <span className={lk.pips} aria-hidden>
                {p.tents.map((_, i) => (
                  <i key={i} data-on={i < placed || undefined} />
                ))}
              </span>
              <span>
                <b>{placed}</b> of {p.tents.length} tents
              </span>
            </span>
          </div>
          <SpeedClock ms={parMs(p)} elapsed={elapsed} stoppedAt={result?.ms} lost={result && !result.solved} />
          {!done ? (
            <>
              <Tools>
                <Tool icon="hint" onClick={hint} cost={HINT_COST} testId="campsite-hint">
                  Hint
                </Tool>
                <Tool icon="clear" onClick={clear} disabled={marks.every((m) => m === 0)}>
                  Clear
                </Tool>
                {canGiveUp && (
                  <Tool icon="flag" onClick={giveUp}>
                    Give up
                  </Tool>
                )}
              </Tools>
              <p className={k.hint}>Tap for a tent, again for grass. Drag to lay grass, or tap a number to fill its line. Tents never touch, not even at the corners.</p>
            </>
          ) : (
            <div className={lk.after}>
              <p className={lk.told}>{result!.solved ? `All ${p.tents.length} tents pitched in ${formatTime(result!.ms)}.` : "Every tree with its own tent, none touching: the only way."}</p>
              <button type="button" className={k.next} onClick={onNext} ref={focusNoScroll} data-testid="next">
                {last ? "See results" : "Next field"} →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
