"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { logicKit as lk, SolveBurst, SpeedClock, useAfter, useElapsed, usePuzzleRun, useSteady } from "@/games/kit/logic-kit";
import { formatTime, type PuzzleScore, scoreParts } from "@/games/kit/logic-score";
import { PointsLine } from "@/games/kit/PointsLine";
import k from "@/games/kit/Stage.module.css";
import { Tool, Tools } from "@/games/kit/Tools";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { boxOf, CELLS, colOf, completedUnits, createPuzzles, MISTAKE_COST, N, parMs, PEERS, type Puzzle, rowOf, scoreSixes } from "./logic";
import s from "./Sixes.module.css";

const DIGITS = [1, 2, 3, 4, 5, 6];

export function SixesGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const puzzles = useMemo(() => createPuzzles(seed, difficulty), [seed, difficulty]);
  const run = usePuzzleRun<PuzzleScore>(puzzles.length, onFinish);
  return (
    <Grid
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

function Grid({ p, round, rounds, total, wins, result, last, onDone, onNext }: { p: Puzzle; round: number; rounds: number; total: number; wins: boolean[]; result?: PuzzleScore; last: boolean; onDone: (r: PuzzleScore) => void; onNext: () => void }) {
  const [grid, setGrid] = useState<number[]>(() => [...p.givens]);
  const [notes, setNotes] = useState<number[]>(() => Array(CELLS).fill(0));
  const [sel, setSel] = useState<number | null>(null);
  const [notesMode, setNotesMode] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [wrong, setWrong] = useState<{ cell: number; d: number; k: number } | null>(null);
  const [wave, setWave] = useState<{ cells: Set<number>; k: number } | null>(null);
  const [gaveUp, setGaveUp] = useState(false);
  const done = !!result;
  const side = useSteady(done);
  const elapsed = useElapsed();
  const canGiveUp = useAfter(60_000);
  const gridRef = useRef(grid);
  gridRef.current = grid;

  const counts = useMemo(() => DIGITS.map((d) => grid.filter((x) => x === d).length), [grid]);
  const selVal = sel !== null ? grid[sel]! : 0;

  const enter = (d: number) => {
    if (done || sel === null || grid[sel]) return;
    if (notesMode) {
      sfx.tap();
      setNotes((ns) => ns.map((m, i) => (i === sel ? m ^ (1 << d) : m)));
      return;
    }
    if (p.solution[sel] !== d) {
      setMistakes((m) => m + 1);
      setWrong((w) => ({ cell: sel, d, k: (w?.k ?? 0) + 1 }));
      sfx.wrong();
      return;
    }
    const next = [...gridRef.current];
    next[sel] = d;
    gridRef.current = next;
    setGrid(next);
    setWrong(null);
    setNotes((ns) => ns.map((m, i) => (i === sel ? 0 : PEERS[sel]!.includes(i) ? m & ~(1 << d) : m)));
    const units = completedUnits(next, sel);
    if (!next.includes(0)) {
      sfx.solved();
      setWave({ cells: new Set(Array.from({ length: CELLS }, (_, i) => i)), k: Date.now() });
      onDone(scoreSixes(p, true, elapsed(), mistakes));
      setSel(null);
    } else if (units.length) {
      sfx.hit(units.length + d);
      setWave({ cells: new Set(units.flat()), k: Date.now() });
    } else sfx.select(d - 1);
  };

  const giveUp = () => {
    if (done) return;
    setGaveUp(true);
    setGrid([...p.solution]);
    setSel(null);
    onDone(scoreSixes(p, false, elapsed(), mistakes));
  };

  const enterRef = useRef(enter);
  enterRef.current = enter;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (done) {
        if (e.key === "Enter") onNext();
        return;
      }
      const d = Number(e.key);
      if (d >= 1 && d <= 6) return enterRef.current(d);
      if (e.key === "n" || e.key === "N") return setNotesMode((m) => !m);
      if (e.key === "Backspace" || e.key === "Delete") {
        setSel((c) => {
          if (c !== null) setNotes((ns) => ns.map((m, i) => (i === c ? 0 : m)));
          return c;
        });
        return;
      }
      const dir = { ArrowUp: -N, ArrowDown: N, ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (dir) {
        e.preventDefault();
        setSel((c) => {
          if (c === null) return 0;
          const r = rowOf(c) + (Math.abs(dir) === N ? Math.sign(dir) : 0);
          const col = colOf(c) + (Math.abs(dir) === 1 ? dir : 0);
          return r < 0 || r >= N || col < 0 || col >= N ? c : r * N + col;
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, onNext]);

  const tone = !result ? undefined : !result.solved ? "miss" : mistakes === 0 ? "perfect" : "good";
  const left = grid.filter((v) => v === 0).length;

  return (
    <div className={s.game}>
      <GameHud
        round={round}
        rounds={rounds}
        label="Grid"
        prompt={result ? <PointsLine points={result.points} parts={scoreParts(result)} multiplier={1} silent={result.solved} missText="Gave up · here's the grid" /> : "1 to 6 in every row, column and box"}
        score={total}
        wins={wins}
      />
      <div className={k.duo}>
        <div className={k.fit}>
          <div className={`${k.stage} ${s.stage}`} data-solved={result?.solved || undefined}>
            <div className={s.board} data-testid="sixes-board" data-solution={p.solution.join("")} data-done={done || undefined} data-solved={result?.solved || undefined}>
              {DIGITS.map((d, i) => (
                <span key={`box${d}`} className={s.box} style={{ gridColumn: i % 2 ? "5 / 8" : "1 / 4", gridRow: `${Math.floor(i / 2) * 3 + 1} / span 2` }} aria-hidden />
              ))}
              {grid.map((v, i) => {
                const r = rowOf(i);
                const c = colOf(i);
                const given = p.givens[i] !== 0;
                const peer = sel !== null && sel !== i && (rowOf(sel) === r || colOf(sel) === c || boxOf(sel) === boxOf(i));
                const same = selVal !== 0 && v === selVal && sel !== i;
                const isWrong = wrong?.cell === i;
                const inWave = wave?.cells.has(i);
                return (
                  <button
                    key={inWave ? `${i}-${wave!.k}` : i}
                    type="button"
                    className={s.cell}
                    style={{ gridColumn: c < 3 ? c + 1 : c + 2, gridRow: r < 2 ? r + 1 : r < 4 ? r + 2 : r + 3, ["--at" as string]: `${(r + c) * 38}ms` }}
                    data-cell={i}
                    data-given={given || undefined}
                    data-filled={(!given && v !== 0) || undefined}
                    data-sel={sel === i || undefined}
                    data-peer={peer || undefined}
                    data-same={same || undefined}
                    data-wave={inWave || undefined}
                    data-revealed={(gaveUp && !given && v !== 0) || undefined}
                    data-wrong={isWrong || undefined}
                    onClick={() => {
                      if (done) return;
                      setSel(i);
                      sfx.tap();
                    }}
                    aria-label={`Row ${r + 1} column ${c + 1}${v ? `, ${v}` : ", empty"}`}
                  >
                    {v !== 0 ? (
                      <span key={`${v}`} className={s.digit}>
                        {v}
                      </span>
                    ) : isWrong ? (
                      <span key={`w${wrong!.k}`} className={s.wrong}>
                        {wrong!.d}
                      </span>
                    ) : notes[i] ? (
                      <span className={s.notes}>
                        {DIGITS.map((d) => (
                          <span key={d} data-on={(notes[i]! >> d) & 1 ? true : undefined}>
                            {d}
                          </span>
                        ))}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
            {tone && <SolveBurst tone={tone} word={tone === "miss" ? "Solution" : tone === "perfect" ? "Flawless" : "Solved"} />}
          </div>
        </div>
        <div className={`${lk.side} ${s.side}`} ref={side}>
          <div className={lk.facts}>
            <span className={lk.fact} data-good={result?.solved || undefined}>
              <span className={lk.bar} aria-hidden>
                <span style={{ transform: `scaleX(${1 - left / p.empties})` }} />
              </span>
              <span>
                <b>{left}</b> to go
              </span>
              {mistakes > 0 && (
                <span className={lk.wrong} key={mistakes}>
                  <b data-testid="sixes-mistakes">{mistakes}</b> wrong
                </span>
              )}
            </span>
          </div>
          <SpeedClock ms={parMs(p)} elapsed={elapsed} stoppedAt={result?.ms} lost={result && !result.solved} />
          {!done ? (
            <>
              <div className={s.pad}>
                {DIGITS.map((d, j) => (
                  <button key={d} type="button" className={`${k.tile} ${s.key}`} onClick={() => enter(d)} disabled={counts[j] === 6} data-tone={counts[j] === 6 ? "good" : "hero"} data-notes={notesMode || undefined} aria-label={`Digit ${d}`}>
                    <span className={s.keyDigit}>{d}</span>
                    <span className={s.keyLeft}>{counts[j] === 6 ? "✓" : `${6 - counts[j]!} left`}</span>
                  </button>
                ))}
              </div>
              <Tools>
                <Tool icon="notes" on={notesMode} onClick={() => setNotesMode((m) => !m)}>
                  Notes {notesMode ? "on" : "off"}
                </Tool>
                <Tool icon="clear" onClick={() => sel !== null && setNotes((ns) => ns.map((m, i) => (i === sel ? 0 : m)))} disabled={sel === null || !notes[sel]}>
                  Clear notes
                </Tool>
                {canGiveUp && (
                  <Tool icon="flag" onClick={giveUp}>
                    Give up
                  </Tool>
                )}
              </Tools>
              <p className={`${k.hint} ${s.hint}`}>
                Tap a square, then a digit. A wrong digit bounces off and costs {MISTAKE_COST}.<span className={k.keys}> Keys 1–6, arrows, N for notes.</span>
              </p>
            </>
          ) : (
            <div className={lk.after}>
              <p className={lk.told}>{result.solved ? `Solved in ${formatTime(result.ms)}${mistakes === 0 ? " without a single mistake" : ` with ${mistakes} mistake${mistakes === 1 ? "" : "s"}`}.` : "The gold digits were missing."}</p>
              <button type="button" className={k.next} onClick={onNext} ref={focusNoScroll}>
                {last ? "See results" : "Next grid"} →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
