"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { logicKit as k, SolveBurst, SpeedMeter, useAfter, useClock, usePuzzleRun } from "@/games/kit/logic-kit";
import { formatTime, scoreParts } from "@/games/kit/logic-score";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { createPuzzles, EXIT_ROW, type GridlockScore, isSolved, parMs, type Puzzle, range, scoreGridlock, SIZE } from "./logic";
import s from "./Gridlock.module.css";

const COLORS = ["#f2b07a", "#9fc0f2", "#b9a7f5", "#f2a0b4", "#f0d77a", "#8fd0c7", "#d4b48c", "#a9d98c", "#e8a0e0", "#c9d3e6"];

export function GridlockGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const puzzles = useMemo(() => createPuzzles(seed, difficulty), [seed, difficulty]);
  const run = usePuzzleRun<GridlockScore>(puzzles.length, onFinish);
  return (
    <Lot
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

interface Drag {
  block: number;
  pointer: number;
  x0: number;
  y0: number;
  from: number;
  lo: number;
  hi: number;
  cellPx: number;
}

function Lot({ p, round, rounds, total, result, last, onDone, onNext }: { p: Puzzle; round: number; rounds: number; total: number; result?: GridlockScore; last: boolean; onDone: (r: GridlockScore) => void; onNext: () => void }) {
  const [history, setHistory] = useState<number[][]>(() => [p.start]);
  const [drag, setDrag] = useState<{ block: number; offset: number } | null>(null);
  const [bump, setBump] = useState<{ block: number; k: number } | null>(null);
  const [replay, setReplay] = useState(false);
  const pos = history[history.length - 1]!;
  const moves = history.length - 1;
  const done = !!result;
  const clock = useClock(done);
  const canGiveUp = useAfter(75_000);
  const boardRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const doneRef = useRef(false);
  const exited = done && isSolved(pos);

  const commitMove = (block: number, to: number) => {
    if (doneRef.current) return;
    const next = [...pos];
    next[block] = to;
    setHistory((h) => [...h, next]);
    if (isSolved(next)) {
      doneRef.current = true;
      sfx.whoosh();
      window.setTimeout(() => sfx.solved(), 180);
      onDone(scoreGridlock(true, moves + 1, p.par, clock.elapsed()));
    } else sfx.place();
  };

  const down = (e: React.PointerEvent<HTMLButtonElement>, block: number) => {
    if (doneRef.current || dragRef.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const [lo, hi] = range(p.blocks, pos, block);
    const cellPx = (boardRef.current?.getBoundingClientRect().width ?? 360) / SIZE;
    dragRef.current = { block, pointer: e.pointerId, x0: e.clientX, y0: e.clientY, from: pos[block]!, lo, hi, cellPx };
    setDrag({ block, offset: 0 });
  };
  const move = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d || e.pointerId !== d.pointer) return;
    const b = p.blocks[d.block]!;
    const raw = (b.horiz ? e.clientX - d.x0 : e.clientY - d.y0) / d.cellPx;
    // Rubber-band a little past the stops so a blocked block feels blocked, not frozen.
    const min = d.lo - d.from;
    const max = d.hi - d.from;
    const offset = raw < min ? min + (raw - min) * 0.15 : raw > max ? max + (raw - max) * 0.15 : raw;
    setDrag({ block: d.block, offset });
  };
  const up = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d || e.pointerId !== d.pointer) return;
    dragRef.current = null;
    const b = p.blocks[d.block]!;
    const raw = (b.horiz ? e.clientX - d.x0 : e.clientY - d.y0) / d.cellPx;
    const to = Math.max(d.lo, Math.min(d.hi, d.from + Math.round(raw)));
    setDrag(null);
    if (to !== d.from) commitMove(d.block, to);
    else if (Math.abs(raw) > 0.25) {
      setBump({ block: d.block, k: performance.now() });
      sfx.thud();
    }
  };

  const keyMove = (e: React.KeyboardEvent, block: number) => {
    const b = p.blocks[block]!;
    const dir = b.horiz ? { ArrowLeft: -1, ArrowRight: 1 }[e.key] : { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!dir || doneRef.current) return;
    e.preventDefault();
    const [lo, hi] = range(p.blocks, pos, block);
    const to = pos[block]! + dir;
    if (to < lo || to > hi) {
      setBump({ block, k: performance.now() });
      sfx.thud();
      return;
    }
    commitMove(block, to);
  };

  const undo = () => {
    if (done || history.length < 2) return;
    sfx.back();
    setHistory((h) => h.slice(0, -1));
  };
  const reset = () => {
    if (done || history.length < 2) return;
    sfx.back();
    setHistory([p.start]);
  };
  const giveUp = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone(scoreGridlock(false, moves, p.par, clock.elapsed()));
    setHistory([p.start]);
    setReplay(true);
  };

  // After giving up, play the shortest solution move by move.
  useEffect(() => {
    if (!replay) return;
    let step = 0;
    const id = window.setInterval(() => {
      const mv = p.path[step++];
      if (!mv) return window.clearInterval(id);
      sfx.place();
      setHistory((h) => {
        const next = [...h[h.length - 1]!];
        next[mv[0]] = mv[1];
        return [...h, next];
      });
    }, 520);
    return () => window.clearInterval(id);
  }, [replay, p.path]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (done && e.key === "Enter") onNext();
      if (!done && (e.key === "z" || e.key === "Backspace")) undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const perfect = result?.solved && result.moves <= result.par;
  const tone = !result ? undefined : !result.solved ? "miss" : perfect ? "perfect" : "good";

  return (
    <div className={s.game}>
      <GameHud
        round={round}
        rounds={rounds}
        label="Lot"
        prompt={
          result ? (
            <PointsLine points={result.points} parts={scoreParts(result, "par")} multiplier={1} silent={result.solved} missText="Gave up · watch the way out" />
          ) : (
            "Slide the blocks, free the gem"
          )
        }
        score={total}
        timer={null}
      />
      <div className={k.stats}>
        <span>
          Time <b className="num">{formatTime(result ? result.ms : clock.shownMs)}</b>
        </span>
        <span data-warn={moves > p.par || undefined} data-good={(done && perfect) || undefined}>
          Moves <b data-testid="gridlock-moves">{result?.solved ? result.moves : moves}</b>
        </span>
        <span>
          Par <b>{p.par}</b>
        </span>
      </div>
      <SpeedMeter ms={parMs(p.par)} frozen={done} />
      <div className={s.wrap}>
        <div
          ref={boardRef}
          className={s.board}
          data-testid="gridlock-board"
          data-path={p.path.map(([b, to]) => `${b}:${to}`).join(",")}
          data-pos={pos.join(",")}
          data-done={done || undefined}
          data-solved={result?.solved || undefined}
          style={{ ["--exit-row" as string]: EXIT_ROW }}
        >
          {Array.from({ length: SIZE * SIZE }, (_, i) => (
            <span key={i} className={s.slot} style={{ left: `${((i % SIZE) * 100) / SIZE}%`, top: `${(Math.floor(i / SIZE) * 100) / SIZE}%` }} />
          ))}
          <span className={s.exit} aria-hidden>
            <span className={s.exitArrow}>›</span>
          </span>
          {p.blocks.map((b, i) => {
            const dragging = drag?.block === i;
            const at = pos[i]! + (dragging ? drag.offset : 0) + (i === 0 && exited ? 3.2 : 0);
            const left = b.horiz ? at : b.line;
            const top = b.horiz ? b.line : at;
            const [lo, hi] = done ? [0, 0] : range(p.blocks, pos, i);
            return (
              <button
                key={bump?.block === i ? `b${i}-${bump.k}` : `b${i}`}
                type="button"
                className={s.block}
                data-block={i}
                data-gem={i === 0 || undefined}
                data-horiz={b.horiz || undefined}
                data-dragging={dragging || undefined}
                data-bump={bump?.block === i || undefined}
                data-stuck={(!done && lo === hi) || undefined}
                disabled={done}
                style={{
                  left: `calc(${(left * 100) / SIZE}% + 3px)`,
                  top: `calc(${(top * 100) / SIZE}% + 3px)`,
                  width: `calc(${((b.horiz ? b.len : 1) * 100) / SIZE}% - 6px)`,
                  height: `calc(${((b.horiz ? 1 : b.len) * 100) / SIZE}% - 6px)`,
                  ["--c" as string]: i === 0 ? "#7fc4a6" : COLORS[(i * 3) % COLORS.length],
                }}
                onPointerDown={(e) => down(e, i)}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={up}
                onKeyDown={(e) => keyMove(e, i)}
                aria-label={i === 0 ? "Gem block" : `${b.horiz ? "Horizontal" : "Vertical"} block ${i}`}
              >
                {i === 0 ? (
                  <svg viewBox="0 0 24 24" className={s.gem} aria-hidden>
                    <path d="M7 4h10l4 5-9 11L3 9z" fill="#e9fff5" fillOpacity="0.9" />
                    <path d="M3 9h18M9 4l3 5 3-5M12 9v11" stroke="#2c7a5c" strokeWidth="1.2" fill="none" />
                  </svg>
                ) : (
                  <span className={s.grip} />
                )}
              </button>
            );
          })}
        </div>
        {tone && <SolveBurst tone={tone} word={tone === "miss" ? "Way out" : perfect ? "Perfect" : "Free!"} />}
      </div>
      {!done ? (
        <div className={k.footer}>
          <div className={k.tools}>
            <button type="button" className={k.ghostBtn} onClick={undo} disabled={history.length < 2}>
              Undo
            </button>
            <button type="button" className={k.ghostBtn} onClick={reset} disabled={history.length < 2}>
              Reset
            </button>
          </div>
          {canGiveUp && (
            <button type="button" className={k.ghostBtn} onClick={giveUp}>
              Give up
            </button>
          )}
        </div>
      ) : (
        <div className={k.footer}>
          <span className={k.note}>
            {result!.solved ? (
              perfect ? (
                <>
                  Out in <b>{result!.moves}</b>, the fewest possible.
                </>
              ) : (
                <>
                  Out in <b>{result!.moves}</b> moves. It can be done in {p.par}.
                </>
              )
            ) : (
              <>The shortest way out takes {p.par} moves.</>
            )}
          </span>
          <button type="button" className={k.next} onClick={onNext} autoFocus>
            {last ? "See results" : "Next lot"} →
          </button>
        </div>
      )}
      <p className={k.hint}>
        Drag blocks along their length. Each slide is one move, however far.<span className={k.keys}> Arrow keys move a focused block, Z undoes.</span>
      </p>
    </div>
  );
}
