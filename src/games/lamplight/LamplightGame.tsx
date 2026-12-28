"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { logicKit as lk, SolveBurst, SpeedClock, useAfter, useElapsed, useSteady } from "@/games/kit/logic-kit";
import { useGridPaint } from "@/games/kit/logic-paint";
import { namedParts } from "@/games/kit/logic-parts";
import { usePerfectPuzzleRun } from "@/games/kit/logic-run";
import { formatTime, type PuzzleScore } from "@/games/kit/logic-score";
import { PointsLine } from "@/games/kit/PointsLine";
import k from "@/games/kit/Stage.module.css";
import { Tool, Tools } from "@/games/kit/Tools";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { check, createBoards, EMPTY, HINT_COST, hintCell, type Lamps, type Mark, parMs, scoreBoard, sightLines, WALL } from "./logic";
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
      wins={run.results.map((r) => r.points > 0)}
      result={run.results[run.index]}
      last={run.last}
      onDone={run.record}
      onNext={run.next}
    />
  );
}

function Room({ p, round, rounds, total, wins, result, last, onDone, onNext }: { p: Lamps; round: number; rounds: number; total: number; wins: boolean[]; result?: PuzzleScore; last: boolean; onDone: (r: PuzzleScore) => void; onNext: () => void }) {
  const n = p.size;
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
  const open = (c: number) => p.cells[c] === EMPTY;

  const commit = (next: Mark[], sound: "lamp" | "dot" | "back" | "none" = "none") => {
    if (doneRef.current) return;
    marksRef.current = next;
    setMarks(next);
    const ch = check(p, next);
    if (ch.solved) {
      doneRef.current = true;
      sfx.solved();
      onDone(scoreBoard(p, true, elapsed(), hintsRef.current));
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
    onDone(scoreBoard(p, false, elapsed(), hintsRef.current));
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

  const sight = useMemo(() => sightLines(n, p.cells), [n, p.cells]);
  /** How many squares its light has come from the nearest lamp: the glow runs out along the lines. */
  const reach = (i: number) => {
    let near = n;
    for (const j of sight[i]!) if (marks[j] === 1) near = Math.min(near, Math.abs(Math.floor(i / n) - Math.floor(j / n)) + Math.abs((i % n) - (j % n)));
    return marks[i] === 1 ? 0 : near;
  };
  const share = ch.litCount / ch.empties;

  return (
    <div className={s.game} data-testid="lamplight" data-phase={done ? "done" : "play"}>
      <GameHud
        round={round}
        rounds={rounds}
        label="Room"
        prompt={result ? <PointsLine points={result.points} parts={namedParts(result, ["hint", "hints"])} multiplier={1} silent={result.solved} missText="Gave up · here are the lamps" /> : "Light every square"}
        score={total}
        wins={wins}
      />
      <div className={k.duo}>
        <div className={k.fit}>
          <div className={`${k.stage} ${s.room}`} data-solved={result?.solved || undefined}>
            <div
              ref={boardRef}
              className={s.board}
              style={{ ["--n" as string]: n }}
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
                    style={{ ["--d" as string]: lit ? reach(i) : 0, ["--at" as string]: done ? `${(r + c) * 35}ms` : undefined }}
                    disabled={done}
                    onClick={(e) => e.detail === 0 && cycle(i)}
                    aria-label={`Row ${r + 1} column ${c + 1}: ${m === 1 ? "lamp" : m === 2 ? "dot" : lit ? "lit" : "dark"}`}
                  >
                    {m === 1 ? <Lantern /> : m === 2 ? <span className={s.dot} /> : null}
                  </button>
                );
              })}
            </div>
            {tone && <SolveBurst tone={tone} word={tone === "miss" ? "Solution" : "All lit"} />}
          </div>
        </div>
        <div className={lk.side} ref={side}>
          <div className={lk.facts}>
            <span className={lk.fact} data-good={share === 1 || undefined}>
              <span className={`${lk.pips} ${lk.bar}`} aria-hidden>
                <span style={{ transform: `scaleX(${share})` }} />
              </span>
              <span>
                <b data-testid="lamplight-lit">{Math.round(share * 100)}%</b> lit, {placed} {placed === 1 ? "lamp" : "lamps"}
              </span>
            </span>
          </div>
          <SpeedClock ms={parMs(p)} elapsed={elapsed} stoppedAt={result?.ms} lost={result && !result.solved} />
          {!done ? (
            <>
              <Tools>
                <Tool icon="hint" onClick={hint} cost={HINT_COST} testId="lamplight-hint">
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
              <p className={k.hint}>Tap for a lamp, again for a dot. Drag to lay dots. A number counts the lamps right beside it, and no lamp may stand in another&apos;s light.</p>
            </>
          ) : (
            <div className={lk.after}>
              <p className={lk.told}>{result!.solved ? `${p.lamps.length} lamps, every square lit in ${formatTime(result!.ms)}.` : "Every square lit, no lamp in another's light: the only way."}</p>
              <button type="button" className={k.next} onClick={onNext} ref={focusNoScroll} data-testid="next">
                {last ? "See results" : "Next room"} →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Lantern() {
  return (
    <svg viewBox="0 0 32 36" className={s.lamp} aria-hidden>
      <path d="M10.5 8a5.5 5.8 0 0 1 11 0" className={s.handle} />
      <path d="M8.5 13h15l2.2 15.5h-19.4Z" className={s.glass} />
      <ellipse cx="16" cy="21.5" rx="4.6" ry="6.6" className={s.flame} />
      <path d="M8.5 13 6.3 28.5M23.5 13l2.2 15.5" className={s.post} />
      <path d="M6.5 13.6q9.5-3.6 19 0l-3.7-6.1q-5.8-2-11.6 0Z" className={s.cap} />
      <path d="M5 27.6h22l1.6 5q-12.6 3.2-25.2 0Z" className={s.cap} />
      <path d="M8.3 12.1q7.7-2.5 15.4 0M6.4 29.3h19" className={s.edge} />
    </svg>
  );
}
