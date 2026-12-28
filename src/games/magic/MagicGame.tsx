"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { SolveBurst } from "@/games/kit/logic-kit";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createPuzzles, LINES_COL, LINES_DIAG, LINES_ROW, lineState, lineSum, PUZZLE_MS, PUZZLES, type Result, scorePuzzle } from "./logic";
import s from "./Magic.module.css";

type Held = { kind: "tile"; value: number } | { kind: "cell"; pos: number } | null;

export function MagicGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const puzzles = useMemo(() => createPuzzles(seed, difficulty), [seed, difficulty]);
  const [index, setIndex] = useState(0);
  const p = puzzles[index]!;
  const [placed, setPlaced] = useState<Record<number, number>>({});
  const [held, setHeld] = useState<Held>(null);
  const [moves, setMoves] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
  const resultsRef = useRef<Result[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const res = results.length > index ? results[index] : undefined;
  const done = !!res;

  const grid = useMemo(() => p.grid.map((v, i) => (p.empty.includes(i) ? (placed[i] ?? null) : v)), [p, placed]);
  const used = new Set(Object.values(placed));
  const tray = p.tiles.filter((t) => !used.has(t));

  const finishPuzzle = useCallback(
    (solved: boolean, g: (number | null)[], m: number) => {
      if (resultsRef.current.length > index) return;
      const correct = p.empty.filter((i) => g[i] === p.grid[i]).length;
      const r = scorePuzzle(p, solved, performance.now() - shownAt.current, m, correct, streakOf(resultsRef.current, (x) => x.solved));
      resultsRef.current = [...resultsRef.current, r];
      setResults(resultsRef.current);
      setHeld(null);
      if (solved) sfx.solved();
    },
    [p, index],
  );
  const timeUpRef = useRef(() => {});
  timeUpRef.current = () => finishPuzzle(false, grid, moves);

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => timeUpRef.current(), PUZZLE_MS);
    return () => window.clearTimeout(id);
  }, [index]);

  const commit = (next: Record<number, number>) => {
    const m = moves + 1;
    setPlaced(next);
    setMoves(m);
    setHeld(null);
    const g = p.grid.map((v, i) => (p.empty.includes(i) ? (next[i] ?? null) : v));
    const full = p.empty.every((i) => next[i] !== undefined);
    const lines = [...LINES_ROW.map((l, i) => [l, p.rows[i]!] as const), ...LINES_COL.map((l, i) => [l, p.cols[i]!] as const), ...(p.diags ? LINES_DIAG.map((l, i) => [l, p.diags![i]!] as const) : [])];
    if (full && lines.every(([l, t]) => lineSum(g, l) === t)) finishPuzzle(true, g, m);
    else if (full) sfx.wrong();
    else sfx.place();
  };

  const tapTile = (value: number) => {
    if (done) return;
    if (held?.kind === "cell" && placed[held.pos] === undefined) {
      // A cell was picked first: drop the tile straight in.
      return commit({ ...placed, [held.pos]: value });
    }
    sfx.select(value % 5);
    setHeld(held?.kind === "tile" && held.value === value ? null : { kind: "tile", value });
  };

  const tapCell = (pos: number) => {
    if (done || !p.empty.includes(pos)) return;
    const here = placed[pos];
    if (held?.kind === "tile") return commit({ ...placed, [pos]: held.value });
    if (held?.kind === "cell") {
      if (held.pos === pos) {
        if (here === undefined) return setHeld(null);
        const next = { ...placed };
        delete next[pos];
        sfx.back();
        setPlaced(next);
        return setHeld(null);
      }
      const from = placed[held.pos];
      const next = { ...placed };
      if (from === undefined) {
        // An empty cell was picked; picking another cell just moves the focus.
        return setHeld({ kind: "cell", pos });
      }
      delete next[held.pos];
      if (here !== undefined) next[held.pos] = here;
      next[pos] = from;
      return commit(next);
    }
    sfx.select(pos % 5);
    setHeld({ kind: "cell", pos });
  };

  const next = useCallback(() => {
    if (resultsRef.current.length <= index) return;
    if (index + 1 < PUZZLES) {
      setPlaced({});
      setHeld(null);
      setMoves(0);
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setHeld(null);
      if (done && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, next]);

  const shown = done ? p.grid : grid;
  const target = (line: number[], t: number, label: string, place: string) => {
    const st = lineState(shown, line, t);
    return (
      <div className={`${s.target} ${place}`} data-state={st} aria-label={`${label} target ${t}, now ${lineSum(shown, line)}`} role="note">
        <span className={`${s.goal} num`}>{t}</span>
        <span className={s.now} key={st}>
          {st === "ok" ? "✓" : `now ${lineSum(shown, line)}`}
        </span>
      </div>
    );
  };
  const filled = p.empty.filter((i) => placed[i] !== undefined).length;

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={PUZZLES}
        label="Square"
        prompt={
          !res ? (
            held?.kind === "tile" ? `Place the ${held.value}` : p.diags ? "Diagonals count too" : "Hit every sum"
          ) : res.solved ? (
            <PointsLine points={res.points} parts={[`${res.base} solved`, `${res.speed} time${res.extra ? ` − ${Math.min(Math.round(res.base / 2), res.extra * 10)} moves` : ""}`]} multiplier={res.multiplier} silent />
          ) : (
            <Miss>
              Time&apos;s up · {res.correct} right · +{res.points}
            </Miss>
          )
        }
        score={sumPoints(results)}
        timer={!res ? { key: `p${index}`, ms: PUZZLE_MS } : null}
        wins={results.map((x) => x.solved)}
      />
      <div className={`${k.duo} ${s.duo}`}>
        <div className={k.fit} style={{ ["--ratio" as string]: p.diags ? 0.863 : 1.024 }}>
          <div
            className={s.board}
            key={index}
            data-diags={p.diags ? true : undefined}
            data-testid="magic-board"
            data-empty={p.empty.join(",")}
            data-solution={p.empty.map((i) => p.grid[i]).join(",")}
            data-result={res ? (res.solved ? "solved" : "timeout") : undefined}
          >
            <span className={`${k.stage} ${s.velvet}`} aria-hidden />
            {p.diags && target(LINES_DIAG[1]!, p.diags[1], "Diagonal up", s.up!)}
            {LINES_ROW.map((row, r) => (
              <div key={r} className={s.row} style={{ ["--r" as string]: r }}>
                {row.map((pos) => {
                  const given = !p.empty.includes(pos);
                  const v = shown[pos];
                  const order = { ["--o" as string]: (pos % 3) + Math.floor(pos / 3) };
                  return given ? (
                    <div key={pos} className={`${k.tile} ${s.cell}`} style={order} data-tone={res?.solved ? "good" : undefined}>
                      <span className="num">{v}</span>
                    </div>
                  ) : (
                    <button
                      key={pos}
                      type="button"
                      className={`${v === null ? k.slot : k.tile} ${s.cell}`}
                      style={order}
                      data-pos={pos}
                      data-tone={!done ? "hero" : res.solved || placed[pos] === p.grid[pos] ? "good" : "foe"}
                      data-on={(held?.kind === "cell" && held.pos === pos) || undefined}
                      data-wanted={(held?.kind === "tile" && v === null) || undefined}
                      onClick={() => tapCell(pos)}
                      disabled={done}
                      aria-label={`Row ${r + 1} column ${(pos % 3) + 1}${v !== null ? `: ${v}` : ", empty"}`}
                    >
                      {v !== null && (
                        <span key={v} className={`${s.val} num`}>
                          {v}
                        </span>
                      )}
                    </button>
                  );
                })}
                {target(row, p.rows[r]!, `Row ${r + 1}`, s.right!)}
              </div>
            ))}
            {LINES_COL.map((col, c) => (
              <Fragment key={`c${c}`}>{target(col, p.cols[c]!, `Column ${c + 1}`, s.below!)}</Fragment>
            ))}
            {p.diags && target(LINES_DIAG[0]!, p.diags[0], "Diagonal down", s.down!)}
            {res?.solved && <SolveBurst tone="perfect" word="Magic!" />}
          </div>
        </div>
        <div className={s.side}>
          <div className={s.tray} data-count={p.tiles.length} data-done={done || undefined}>
            {p.tiles.map((t) => {
              const out = !used.has(t);
              return (
                <span key={`${index}-${t}`} className={`${k.slot} ${s.nest}`}>
                  <button
                    type="button"
                    className={`${k.tile} ${s.tile}`}
                    data-tone="hero"
                    data-on={(held?.kind === "tile" && held.value === t) || undefined}
                    data-used={!out || undefined}
                    onClick={() => out && tapTile(t)}
                    disabled={done || !out}
                    aria-label={`Tile ${t}`}
                  >
                    <span className="num">{t}</span>
                  </button>
                </span>
              );
            })}
          </div>
          <div className={s.actions}>
            {!res ? (
              <>
                <button
                  type="button"
                  className={k.quiet}
                  onClick={() => {
                    setPlaced({});
                    setHeld(null);
                    sfx.back();
                  }}
                  disabled={filled === 0}
                >
                  Clear
                </button>
                <span className={s.status}>{tray.length === 0 ? "All placed. Swap tiles to fix the orange sums." : `${filled} of ${p.empty.length} placed · ${moves} moves`}</span>
              </>
            ) : (
              <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
                {index + 1 < PUZZLES ? "Next square →" : "See results →"}
              </button>
            )}
          </div>
          <p className={`${k.hint} ${s.hint}`}>Tap a tile, then a cell. Tap two placed tiles to swap them, or one twice to take it back.</p>
        </div>
      </div>
    </div>
  );
}
