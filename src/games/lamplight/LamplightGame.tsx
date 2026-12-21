"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { logicKit as k, SolveBurst, SpeedMeter, useAfter, useClock } from "@/games/kit/logic-kit";
import { useGridPaint } from "@/games/kit/logic-paint";
import { namedParts } from "@/games/kit/logic-parts";
import { usePerfectPuzzleRun } from "@/games/kit/logic-run";
import { formatTime, type PuzzleScore } from "@/games/kit/logic-score";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { check, createBoards, EMPTY, HINT_COST, hintCell, type Lamps, type Mark, parMs, scoreBoard, WALL } from "./logic";
import s from "./Lamplight.module.css";

export function LamplightGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const boards = useMemo(() => createBoards(seed, difficulty), [seed, difficulty]);
  const run = usePerfectPuzzleRun<PuzzleScore>(boards.length, onFinish);
  return (
    <Room
      key={`${seed}:${difficulty}:${run.index}`}
      p={boards[run.index]!}
      round={run.index + 1}
      rounds={boards.length}
      total={run.total}
      result={run.results[run.index]}
      last={run.last}
      onDone={run.record}
      onNext={run.next}
    />
  );
}

function Room({ p, round, rounds, total, result, last, onDone, onNext }: { p: Lamps; round: number; rounds: number; total: number; result?: PuzzleScore; last: boolean; onDone: (r: PuzzleScore) => void; onNext: () => void }) {
  const n = p.size;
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
  const open = (c: number) => p.cells[c] === EMPTY;

  const commit = (next: Mark[], sound: "lamp" | "dot" | "back" | "none" = "none") => {
    if (doneRef.current) return;
    marksRef.current = next;
    setMarks(next);
    const ch = check(p, next);
    if (ch.solved) {
      doneRef.current = true;
      sfx.solved();
      onDone(scoreBoard(p, true, clock.elapsed(), hintsRef.current));
      return;
    }
    if (sound === "lamp") (ch.clash.size ? sfx.thud() : sfx.place());
    else if (sound === "dot") sfx.tap();
    else if (sound === "back") sfx.back();
  };

  const cycle = (cell: number) => {
    if (!open(cell) || doneRef.current) return;
    const next = [...marksRef.current];
    next[cell] = ((next[cell]! + 1) % 3) as Mark;
    commit(next, next[cell] === 1 ? "lamp" : next[cell] === 2 ? "dot" : "back");
  };

  const paint = useGridPaint({
    boardRef,
    enabled: !done,
    stateOf: (c) => (!open(c) ? "other" : marksRef.current[c] === 0 ? "empty" : marksRef.current[c] === 2 ? "mark" : "other"),
    onTap: cycle,
    onPaint: (cells, mode) => {
      const next = [...marksRef.current];
      cells.forEach((c) => (next[c] = mode === "mark" ? 2 : 0));
      commit(next, mode === "mark" ? "dot" : "back");
    },
  });

  const hint = () => {
    const cell = hintCell(p, marksRef.current);
    if (cell === null || doneRef.current) return;
    hintsRef.current++;
    setHints(hintsRef.current);
    setFlash({ cell, k: performance.now() });
    sfx.sparkle();
    const next = [...marksRef.current];
    next[cell] = p.lamps.includes(cell) ? 1 : 2;
    commit(next);
  };
  const clear = () => commit(Array<Mark>(n * n).fill(0), "back");
  const giveUp = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    const sol = Array<Mark>(n * n).fill(0);
    p.lamps.forEach((t) => (sol[t] = 1));
    marksRef.current = sol;
    setMarks(sol);
    onDone(scoreBoard(p, false, clock.elapsed(), hintsRef.current));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (done && e.key === "Enter") onNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, onNext]);

  const ch = check(p, marks);
  const placed = marks.filter((m, i) => m === 1 && open(i)).length;
  const tone = !result ? undefined : !result.solved ? "miss" : result.mistakes ? "good" : "perfect";

  return (
    <div className={s.game} data-testid="lamplight" data-phase={done ? "done" : "play"}>
      <GameHud
        round={round}
        rounds={rounds}
        label="Room"
        prompt={result ? <PointsLine points={result.points} parts={namedParts(result, ["hint", "hints"])} multiplier={1} silent={result.solved} missText="Gave up · here are the lamps" /> : "Light every square"}
        score={total}
        timer={null}
      />
      <div className={k.stats}>
        <span>
          Time <b className="num">{formatTime(result ? result.ms : clock.shownMs)}</b>
        </span>
        <span data-good={ch.litCount === ch.empties || undefined}>
          Lit <b data-testid="lamplight-lit">{Math.round((ch.litCount / ch.empties) * 100)}%</b>
        </span>
        <span>
          Lamps <b>{placed}</b>
        </span>
        {hints > 0 && (
          <span data-warn>
            Hints <b>{hints}</b>
          </span>
        )}
      </div>
      <SpeedMeter ms={parMs(p)} frozen={done} />
      <div className={s.wrap} style={{ width: "min(100%, 470px, 54dvh)" }}>
        <div
          ref={boardRef}
          className={s.board}
          style={{ gridTemplateColumns: `repeat(${n}, 1fr)`, gridTemplateRows: `repeat(${n}, 1fr)` }}
          data-testid="lamplight-board"
          data-size={n}
          data-solution={p.lamps.join(",")}
          data-solved={result?.solved || undefined}
          {...paint}
        >
          {p.cells.map((v, i) => {
            const r = Math.floor(i / n);
            const c = i % n;
            if (v !== EMPTY) {
              const num = v !== WALL;
              return (
                <span key={i} className={s.wall} data-cell={i} data-num={num ? v : undefined} data-state={num && !(v === 0 && ch.wallState.get(i) === "full") ? ch.wallState.get(i) : undefined} aria-label={num ? `Wall, needs ${v} lamp${v === 1 ? "" : "s"} beside it` : "Wall"} role="img">
                  {num ? v : null}
                </span>
              );
            }
            const m = marks[i]!;
            const lit = ch.lit[i]! > 0;
            return (
              <button
                key={flash?.cell === i ? `${i}-${flash.k}` : i}
                type="button"
                className={s.cell}
                data-cell={i}
                data-mark={m}
                data-lit={lit || undefined}
                data-clash={ch.clash.has(i) || undefined}
                data-flash={flash?.cell === i || undefined}
                style={done ? { animationDelay: `${(r + c) * 30}ms` } : undefined}
                disabled={done}
                onClick={(e) => e.detail === 0 && cycle(i)}
                aria-label={`Row ${r + 1} column ${c + 1}: ${m === 1 ? "lamp" : m === 2 ? "dot" : lit ? "lit" : "dark"}`}
              >
                {m === 1 ? <span className={s.lamp} /> : m === 2 ? <span className={s.dot} /> : null}
              </button>
            );
          })}
        </div>
        {tone && <SolveBurst tone={tone} word={tone === "miss" ? "Solution" : "All lit"} />}
      </div>
      {!done ? (
        <>
          <div className={k.footer}>
            <div className={k.tools}>
              <button type="button" className={k.ghostBtn} onClick={hint} data-testid="lamplight-hint">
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
          <p className={k.hint}>Tap a square for a lamp, again for a dot, again to clear. Drag to lay dots. A number counts the lamps right beside its wall.</p>
        </>
      ) : (
        <div className={k.footer}>
          <span className={k.note}>{result!.solved ? <>{p.lamps.length} lamps, every square lit in <b>{formatTime(result!.ms)}</b>.</> : "Every square lit, no lamp in another's light: the only way."}</span>
          <button type="button" className={k.next} onClick={onNext} ref={focusNoScroll} data-testid="next">
            {last ? "See results" : "Next room"} →
          </button>
        </div>
      )}
    </div>
  );
}
