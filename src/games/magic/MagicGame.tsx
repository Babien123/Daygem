"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { Burst } from "@/games/kit/numbersKit";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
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
  const [burst, setBurst] = useState(0);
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
      if (solved) {
        setBurst((b) => b + 1);
        sfx.solved();
      }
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
    const lines = [...LINES_ROW.map((l, k) => [l, p.rows[k]!] as const), ...LINES_COL.map((l, k) => [l, p.cols[k]!] as const), ...(p.diags ? LINES_DIAG.map((l, k) => [l, p.diags![k]!] as const) : [])];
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
  const target = (line: number[], t: number, label: string, extra?: string) => {
    const st = lineState(shown, line, t);
    return (
      <div className={`${s.target} ${extra ?? ""}`} data-state={st} aria-label={`${label} target ${t}, now ${lineSum(shown, line)}`} role="note">
        <span className={`${s.goal} num`}>{t}</span>
        <span className={s.now}>{st === "ok" ? "✓" : lineSum(shown, line)}</span>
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
            <PointsLine points={res.points} parts={[`${res.base} solved`, `${res.speed} time`, ...(res.extra ? [`−${Math.min(Math.round(res.base / 2), res.extra * 10)} moves`] : [])]} multiplier={res.multiplier} silent />
          ) : (
            <span className={s.bad}>
              <MissSound />
              Time&apos;s up · {res.correct} right · +{res.points}
            </span>
          )
        }
        score={sumPoints(results)}
        timer={!res ? { key: `p${index}`, ms: PUZZLE_MS } : null}
      />
      <div className={s.boardWrap} key={`b${index}`} data-testid="magic-board" data-empty={p.empty.join(",")} data-solution={p.empty.map((i) => p.grid[i]).join(",")} data-result={res ? (res.solved ? "solved" : "timeout") : undefined}>
        <Burst k={burst} big />
        <div className={s.board} data-diags={p.diags ? true : undefined}>
          {p.diags && (
            <>
              <span className={s.spacer} />
              <span className={s.spacer} />
              <span className={s.spacer} />
              {target(LINES_DIAG[1]!, p.diags[1], "Diagonal up", s.diagUp)}
            </>
          )}
          {LINES_ROW.map((row, r) => (
            <div key={r} className={s.rowWrap}>
              {row.map((pos) => {
                const given = !p.empty.includes(pos);
                const v = shown[pos];
                return given ? (
                  <div key={pos} className={s.cell} data-given>
                    <span className="num">{v}</span>
                  </div>
                ) : (
                  <button
                    key={pos}
                    type="button"
                    className={s.cell}
                    data-pos={pos}
                    data-filled={v !== null || undefined}
                    data-held={(held?.kind === "cell" && held.pos === pos) || undefined}
                    data-wanted={(held?.kind === "tile" && v === null) || undefined}
                    data-solved={(done && res?.solved) || undefined}
                    data-wrong={(done && !res?.solved && placed[pos] !== p.grid[pos]) || undefined}
                    style={{ animationDelay: done ? `${(pos % 3) * 50 + Math.floor(pos / 3) * 50}ms` : undefined }}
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
              {target(row, p.rows[r]!, `Row ${r + 1}`)}
            </div>
          ))}
          {LINES_COL.map((col, c) => (
            <div key={`c${c}`} className={s.colTarget}>
              {target(col, p.cols[c]!, `Column ${c + 1}`)}
            </div>
          ))}
          {p.diags ? target(LINES_DIAG[0]!, p.diags[0], "Diagonal down", s.diagDown) : <span className={s.spacer} />}
        </div>
      </div>
      <div className={s.trayRow}>
        <div className={s.tray} data-count={p.tiles.length}>
          {p.tiles.map((t) => {
            const out = !used.has(t);
            return (
              <button
                key={t}
                type="button"
                className={s.tile}
                data-held={(held?.kind === "tile" && held.value === t) || undefined}
                data-used={!out || undefined}
                onClick={() => out && tapTile(t)}
                disabled={done || !out}
                aria-label={`Tile ${t}`}
              >
                <span className="num">{t}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className={s.actions}>
        {!res ? (
          <>
            <button
              type="button"
              className={s.ghost}
              onClick={() => {
                setPlaced({});
                setHeld(null);
                sfx.back();
              }}
              disabled={filled === 0}
            >
              Clear
            </button>
            <span className={s.status}>
              {tray.length === 0 ? "All placed. Swap tiles to fix the red sums." : `${filled} of ${p.empty.length} placed · ${moves} moves`}
            </span>
          </>
        ) : (
          <button type="button" className={s.primary} onClick={next} autoFocus>
            {index + 1 < PUZZLES ? "Next square" : "See results"}
          </button>
        )}
      </div>
      <p className={s.hint}>Tap a tile, then a cell. Tap two placed tiles to swap them, or one twice to take it back.</p>
    </div>
  );
}
