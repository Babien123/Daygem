"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { regionPath, seams } from "@/games/kit/grid-outline";
import { logicKit as lk, SolveBurst, useAfter, useElapsed, useSteady } from "@/games/kit/logic-kit";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { Tool, Tools } from "@/games/kit/Tools";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { conflicts, createPuzzles, type Mark, parMs, type Puzzle, scoreSolve, type Solve, solved } from "./logic";
import s from "./Crowns.module.css";

const SKIP_AFTER_MS = 60_000;
/** Light and deep side of each field, and its thick lower edge. Neighbours in the list are far apart in hue. */
const FIELDS = [
  ["#a987ff", "#6d3cea", "#3d1a99"],
  ["#ff8a5c", "#e24a22", "#8f2108"],
  ["#4fcdff", "#0f86dc", "#07498a"],
  ["#aee34a", "#57a51e", "#2c6109"],
  ["#ff86c4", "#d8318c", "#861054"],
  ["#5f8bff", "#2a4ce0", "#132a94"],
  ["#ffca45", "#e79a12", "#935406"],
  ["#36dca2", "#0b9a68", "#035a3c"],
  ["#dc7cf5", "#9c2fc8", "#5a1080"],
] as const;

export function CrownsGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const puzzles = useMemo(() => createPuzzles(seed, difficulty), [seed, difficulty]);
  const [round, setRound] = useState(0);
  const [results, setResults] = useState<Solve[]>([]);
  const resultsRef = useRef<Solve[]>([]);
  const gameStart = useRef(0);
  const finished = useRef(false);
  useEffect(() => {
    gameStart.current = performance.now();
  }, []);

  const p = puzzles[round]!;
  const res = results[round];

  const done = useCallback((r: Solve) => {
    resultsRef.current = [...resultsRef.current, r];
    setResults(resultsRef.current);
  }, []);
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

  return (
    <div className={s.game}>
      <GameHud
        round={round + 1}
        rounds={puzzles.length}
        label="Puzzle"
        prompt={
          !res ? (
            "One crown in every row, column and colour"
          ) : res.ms !== null ? (
            <PointsLine points={res.points} parts={["200 solved", `${res.points - 200} speed`]} multiplier={1} />
          ) : (
            <Miss>Gave up · here&apos;s the solution</Miss>
          )
        }
        score={sumPoints(results)}
        timer={res ? null : { key: `t${round}`, ms: parMs(p.size) }}
      />
      <Board key={round} p={p} result={res} last={round + 1 === puzzles.length} onDone={done} onNext={next} />
    </div>
  );
}

function Board({ p, result, last, onDone, onNext }: { p: Puzzle; result?: Solve; last: boolean; onDone: (r: Solve) => void; onNext: () => void }) {
  const n = p.size;
  const phase = !result ? "play" : result.ms !== null ? "solved" : "skipped";
  const side = useSteady(!!result);
  const [marks, setMarks] = useState<Mark[]>(() => Array(n * n).fill(0));
  const marksRef = useRef<Mark[]>(marks);
  const doneRef = useRef(false);
  const paint = useRef<{ start: number; moved: boolean } | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const elapsed = useElapsed();
  const canSkip = useAfter(SKIP_AFTER_MS);

  const fields = useMemo(
    () => Array.from({ length: Math.max(...p.regions) + 1 }, (_, id) => ({ id, d: regionPath(n, p.regions, id, 0.035, 0.24, 0.13), paint: FIELDS[id % FIELDS.length]! })),
    [n, p.regions],
  );
  const lines = useMemo(() => seams(n, p.regions, 0.14), [n, p.regions]);

  const commit = (next: Mark[]) => {
    if (doneRef.current) return;
    const was = marksRef.current;
    const crowns = (m: readonly Mark[]) => m.filter((x) => x === 2).length;
    const filled = (m: readonly Mark[]) => m.filter((x) => x !== 0).length;
    if (crowns(next) > crowns(was)) sfx.place();
    else if (filled(next) > filled(was)) sfx.tap();
    else if (filled(next) < filled(was)) sfx.back();
    marksRef.current = next;
    setMarks(next);
    if (solved(p, next)) {
      doneRef.current = true;
      onDone(scoreSolve(n, elapsed()));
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

  const skip = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    const sol = Array<Mark>(n * n).fill(0);
    p.solution.forEach((c, r) => (sol[r * n + c] = 2));
    marksRef.current = sol;
    setMarks(sol);
    onDone(scoreSolve(n, null));
  };

  const bad = conflicts(p, marks);
  const crowns = marks.filter((m) => m === 2).length;
  const crowned = new Set(marks.flatMap((m, i) => (m === 2 && !bad.has(i) ? [p.regions[i]!] : [])));

  return (
    <div className={k.duo}>
      <div className={k.fit}>
        <div className={`${k.stage} ${s.stage}`} data-solved={phase === "solved" || undefined}>
          <div
            ref={boardRef}
            className={s.board}
            style={{ ["--n" as string]: n }}
            data-phase={phase}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={() => (paint.current = null)}
            data-testid="crowns-board"
            data-size={n}
          >
            <svg viewBox={`0 0 ${n} ${n}`} className={s.fields} aria-hidden>
              <defs>
                {fields.map(({ id, paint: [a, b] }) => (
                  <linearGradient key={id} id={`crowns-f${id}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor={a} />
                    <stop offset="1" stopColor={b} />
                  </linearGradient>
                ))}
                <linearGradient id="crowns-gold" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#ffca54" />
                  <stop offset=".34" stopColor="#ffc23a" />
                  <stop offset=".72" stopColor="#f9a11f" />
                  <stop offset="1" stopColor="#c86a0c" />
                </linearGradient>
                <symbol id="crowns-crown" viewBox="0 0 24 22">
                  <path d="M3.4 17.6 1.6 6.4 7.3 11.6 12 2.6l4.7 9 5.7-5.2-1.8 11.2Q12 21 3.4 17.6Z" fill="#7c3304" stroke="#7c3304" strokeWidth="2.6" strokeLinejoin="round" transform="translate(0 .9)" />
                  <path d="M3.4 17.6 1.6 6.4 7.3 11.6 12 2.6l4.7 9 5.7-5.2-1.8 11.2Q12 21 3.4 17.6Z" fill="url(#crowns-gold)" stroke="url(#crowns-gold)" strokeWidth="1.1" strokeLinejoin="round" />
                  <path d="M12 2.6l4.7 9 5.7-5.2-1.8 11.2q-4.3 1.65-8.6 1.65Z" fill="#c05a06" opacity=".28" />
                  <path d="M12 2.6 7.3 11.6 1.6 6.4l1.6 9.6 5-2.4Z" fill="#fff2b0" opacity=".62" />
                  <path d="M3.2 15.3Q12 18.8 20.8 15.3" fill="none" stroke="#fff3b8" strokeWidth=".8" opacity=".9" />
                  <path d="M3.2 8.6 7.4 12.7 11.6 4.9" fill="none" stroke="#fff" strokeWidth=".9" strokeLinejoin="round" strokeLinecap="round" opacity=".9" />
                  <circle cx="1.7" cy="6" r="1.5" fill="#ffe27a" /><circle cx="12" cy="2.3" r="1.8" fill="#ffe27a" /><circle cx="22.3" cy="6" r="1.5" fill="#ffd257" />
                  <circle cx="11.4" cy="1.7" r=".6" fill="#fff" />
                  <ellipse cx="12" cy="17.1" rx="1.9" ry="1.5" fill="#ff3f6c" stroke="#ffe7a0" strokeWidth=".5" />
                  <circle cx="6.6" cy="16.3" r="1" fill="#46c8ff" /><circle cx="17.4" cy="16.3" r="1" fill="#46c8ff" />
                </symbol>
              </defs>
              {fields.map(({ id, d, paint: [, , lo] }, i) => (
                <g key={id} className={s.field} style={{ animationDelay: `${i * 45}ms` }} data-crowned={crowned.has(id) || undefined}>
                  <path d={d} fill={lo} fillRule="evenodd" transform="translate(0 .05)" />
                  <path d={d} fill={`url(#crowns-f${id})`} fillRule="evenodd" transform="translate(0 -.02)" />
                  <path d={d} fill="none" stroke="#fff" strokeOpacity=".42" strokeWidth=".026" transform="translate(0 -.006)" />
                  <path d={d} className={s.gilt} transform="translate(0 -.02)" />
                </g>
              ))}
              <path d={lines} className={s.seams} />
            </svg>
            {marks.map((m, cell) => (
              <div
                key={cell}
                className={s.cell}
                data-cell={cell}
                data-region={p.regions[cell]}
                data-mark={m}
                data-bad={bad.has(cell) || undefined}
                style={phase === "play" ? undefined : { ["--at" as string]: `${(Math.floor(cell / n) + (cell % n)) * 45}ms` }}
              >
                {m === 1 && (
                  <svg viewBox="0 0 24 24" className={s.cross} aria-hidden>
                    <path d="m7 7 10 10M17 7 7 17" />
                    <path d="m7 7 10 10M17 7 7 17" />
                  </svg>
                )}
                {m === 2 && (
                  <svg viewBox="0 0 24 22" className={s.crown} role="img" aria-label="Crown">
                    <use href="#crowns-crown" width="24" height="22" />
                  </svg>
                )}
              </div>
            ))}
          </div>
          {phase !== "play" && <SolveBurst tone={phase === "solved" ? "perfect" : "miss"} word={phase === "solved" ? "Crowned!" : "Solution"} />}
        </div>
      </div>
      <div className={lk.side} ref={side}>
        <div className={lk.facts}>
          <span className={lk.fact} data-good={phase === "solved" || undefined}>
            <span className={lk.pips} aria-hidden>
              {Array.from({ length: n }, (_, i) => (
                <i key={i} data-on={i < crowns || undefined} />
              ))}
            </span>
            <span>
              <b>{crowns}</b> of {n} crowns
            </span>
          </span>
        </div>
        {phase === "play" ? (
          <>
            <Tools className={lk.roomy}>
              <Tool icon="clear" onClick={() => commit(Array<Mark>(n * n).fill(0))} disabled={marks.every((m) => m === 0)}>
                Clear
              </Tool>
              {canSkip && (
                <Tool icon="flag" onClick={skip}>
                  Give up
                </Tool>
              )}
            </Tools>
            <p className={k.hint}>Tap once for a cross, twice for a crown. Drag to cross out squares. Crowns can&apos;t touch, not even at the corners.</p>
          </>
        ) : (
          <div className={lk.after}>
            <p className={lk.told}>{result!.ms !== null ? `All ${n} crowns in ${(result!.ms / 1000).toFixed(1)} s.` : "One in every row, column and colour: the only way."}</p>
            <button type="button" className={k.next} onClick={onNext} ref={focusNoScroll}>
              {last ? "See results" : "Next puzzle"} →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
