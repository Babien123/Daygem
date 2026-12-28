"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { type HueId, paint } from "@/components/play/palette";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { logicKit as lk, SolveBurst, SpeedClock, useAfter, useElapsed, usePuzzleRun, useSteady } from "@/games/kit/logic-kit";
import { formatTime, scoreParts } from "@/games/kit/logic-score";
import { PointsLine } from "@/games/kit/PointsLine";
import k from "@/games/kit/Stage.module.css";
import { Tool, Tools } from "@/games/kit/Tools";
import { White } from "@/games/kit/White";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { createPuzzles, EXIT_ROW, type GridlockScore, isSolved, parMs, type Puzzle, range, scoreGridlock, SIZE } from "./logic";
import s from "./Gridlock.module.css";

/** The blocks in the way. No green: that is the gem's, and no red: that is the lot's. */
const HUES: readonly HueId[] = ["violet", "gold", "ice", "pink", "blue", "teal", "orchid"];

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
      wins={run.wins}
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

function Lot({ p, round, rounds, total, wins, result, last, onDone, onNext }: { p: Puzzle; round: number; rounds: number; total: number; wins: boolean[]; result?: GridlockScore; last: boolean; onDone: (r: GridlockScore) => void; onNext: () => void }) {
  const [history, setHistory] = useState<number[][]>(() => [p.start]);
  const [drag, setDrag] = useState<{ block: number; offset: number } | null>(null);
  const [bump, setBump] = useState<{ block: number; k: number } | null>(null);
  const [replay, setReplay] = useState(false);
  const pos = history[history.length - 1]!;
  const moves = history.length - 1;
  const done = !!result;
  const side = useSteady(done);
  const elapsed = useElapsed();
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
      onDone(scoreGridlock(true, moves + 1, p.par, elapsed()));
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
    onDone(scoreGridlock(false, moves, p.par, elapsed()));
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

  const lane = drag && dragRef.current ? { b: p.blocks[drag.block]!, lo: dragRef.current.lo, hi: dragRef.current.hi } : null;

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
        wins={wins}
      />
      <div className={k.duo}>
        <div className={k.fit} style={{ ["--ratio" as string]: 1.03 }}>
          <div className={`${k.stage} ${s.lot}`} data-solved={result?.solved || undefined}>
            <div
              ref={boardRef}
              className={s.board}
              data-testid="gridlock-board"
              data-path={p.path.map(([b, to]) => `${b}:${to}`).join(",")}
              data-pos={pos.join(",")}
              data-done={done || undefined}
              data-solved={result?.solved || undefined}
              style={{ ["--exit-row" as string]: EXIT_ROW, ["--size" as string]: SIZE }}
            >
              <span className={s.floor} aria-hidden />
              <span className={s.exit} aria-hidden>
                <White />
                <White />
              </span>
              {lane && (
                <span
                  className={s.lane}
                  aria-hidden
                  style={{
                    ["--x" as string]: lane.b.horiz ? lane.lo : lane.b.line,
                    ["--y" as string]: lane.b.horiz ? lane.b.line : lane.lo,
                    ["--w" as string]: lane.b.horiz ? lane.hi - lane.lo + lane.b.len : 1,
                    ["--h" as string]: lane.b.horiz ? 1 : lane.hi - lane.lo + lane.b.len,
                  }}
                />
              )}
              {p.blocks.map((b, i) => {
                const dragging = drag?.block === i;
                const at = pos[i]! + (dragging ? drag.offset : 0) + (i === 0 && exited ? 3.2 : 0);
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
                      ...paint(i === 0 ? "green" : HUES[(i * 3) % HUES.length]!),
                      ["--x" as string]: b.horiz ? at : b.line,
                      ["--y" as string]: b.horiz ? b.line : at,
                      ["--w" as string]: b.horiz ? b.len : 1,
                      ["--h" as string]: b.horiz ? 1 : b.len,
                      ["--at" as string]: `${i * 35}ms`,
                    }}
                    onPointerDown={(e) => down(e, i)}
                    onPointerMove={move}
                    onPointerUp={up}
                    onPointerCancel={up}
                    onKeyDown={(e) => keyMove(e, i)}
                    aria-label={i === 0 ? "Gem block" : `${b.horiz ? "Horizontal" : "Vertical"} block ${i}`}
                  >
                    {i === 0 ? <Gem /> : <span className={s.grip} />}
                  </button>
                );
              })}
            </div>
            {tone && <SolveBurst tone={tone} word={tone === "miss" ? "Way out" : perfect ? "Perfect" : "Free!"} />}
          </div>
        </div>
        <div className={lk.side} ref={side}>
          <div className={lk.facts}>
            <span className={lk.fact} data-good={(result?.solved && perfect) || undefined}>
              <span className={lk.pips} aria-hidden>
                {Array.from({ length: Math.max(p.par, Math.min(moves, p.par + 6)) }, (_, i) => (
                  <i key={i} data-on={i >= moves ? undefined : i < p.par ? "" : "over"} />
                ))}
              </span>
              <span>
                <b data-testid="gridlock-moves">{result?.solved ? result.moves : moves}</b> {(result?.solved ? result.moves : moves) === 1 ? "move" : "moves"}, par {p.par}
              </span>
            </span>
          </div>
          <SpeedClock ms={parMs(p.par)} elapsed={elapsed} stoppedAt={result?.ms} lost={result && !result.solved} />
          {!done ? (
            <>
              <Tools>
                <Tool icon="undo" onClick={undo} disabled={history.length < 2}>
                  Undo
                </Tool>
                <Tool icon="reset" onClick={reset} disabled={history.length < 2}>
                  Reset
                </Tool>
                {canGiveUp && (
                  <Tool icon="flag" onClick={giveUp}>
                    Give up
                  </Tool>
                )}
              </Tools>
              <p className={k.hint}>
                Drag blocks along their length to clear the way to the gate. Each slide is one move, however far.<span className={k.keys}> Arrow keys move a focused block, Z undoes.</span>
              </p>
            </>
          ) : (
            <div className={lk.after}>
              <p className={lk.told}>
                {!result!.solved
                  ? `The shortest way out takes ${p.par} moves.`
                  : perfect
                    ? `Out in ${result!.moves} moves and ${formatTime(result!.ms)}, the fewest possible.`
                    : `Out in ${result!.moves} moves. It can be done in ${p.par}.`}
              </p>
              <button type="button" className={k.next} onClick={onNext} ref={focusNoScroll}>
                {last ? "See results" : "Next lot"} →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** The diamond on the block you free. */
function Gem() {
  return (
    <svg viewBox="0 0 48 40" className={s.gem} aria-hidden>
      <path d="M13 3h22l11 12.5L24 38 2 15.5Z" fill="#fff" />
      <path d="M13 3h22l11 12.5H2Z" fill="#d6ffee" />
      <path d="M2 15.5h13.5L24 38Z" fill="#a4f7d6" />
      <path d="M46 15.5H32.5L24 38Z" fill="#5fdcae" />
      <path d="M13 3 2 15.5h13.5Z" fill="#f4fffb" />
      <path d="M35 3l11 12.5H32.5Z" fill="#a4f7d6" />
      <path d="M2 15.5h44M13 3l2.5 12.5L24 3l8.5 12.5L35 3M15.5 15.5 24 38l8.5-22.5" fill="none" stroke="#0b8f62" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  );
}
