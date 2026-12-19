"use client";

import { Spark } from "@/games/kit/Juice";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createPuzzle, lineCells, match, SIZE, TIME_MS, timeBonus, wordPoints, WORDS } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Seek.module.css";

const HUES = [285, 150, 30, 200, 340, 95];

export function SeekGame({ seed, onFinish }: GameViewProps) {
  const puzzle = useMemo(() => createPuzzle(seed), [seed]);
  const [found, setFound] = useState<string[]>([]);
  const [sel, setSel] = useState<number[] | null>(null);
  const [left, setLeft] = useState(TIME_MS);
  const [over, setOver] = useState<"won" | "time" | null>(null);
  const [flash, setFlash] = useState<{ n: number; ok: boolean; text: string } | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const startCell = useRef<number | null>(null);
  const deadline = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const foundRef = useRef<string[]>([]);
  const leftAtWin = useRef(0);

  useEffect(() => {
    gameStart.current = performance.now();
    deadline.current = performance.now() + TIME_MS;
    let raf = 0;
    const tick = () => {
      const t = deadline.current - performance.now();
      setLeft(Math.max(0, t));
      if (t <= 0) {
        sfx.timeUp();
        return setOver((o) => o ?? "time");
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const rounds: RoundOutcome[] = foundRef.current.map(wordPoints);
      const bonus = over === "won" ? timeBonus(leftAtWin.current) : 0;
      if (bonus && rounds.length) rounds[rounds.length - 1] = { ...rounds[rounds.length - 1]!, points: rounds[rounds.length - 1]!.points + bonus };
      onFinish({
        score: rounds.reduce((a, r) => a + r.points, 0),
        rounds: rounds.length ? rounds : [{ points: 0, quality: 0 }],
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }, over === "won" ? 2600 : 2200);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const cellAt = (x: number, y: number): number | null => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-cell]");
    return el && gridRef.current?.contains(el) ? Number(el.dataset.cell) : null;
  };

  const down = (e: React.PointerEvent) => {
    if (over) return;
    const c = cellAt(e.clientX, e.clientY);
    if (c === null) return;
    e.preventDefault();
    gridRef.current?.setPointerCapture?.(e.pointerId);
    startCell.current = c;
    setSel([c]);
    sfx.select(0);
  };
  const move = (e: React.PointerEvent) => {
    if (startCell.current === null) return;
    const c = cellAt(e.clientX, e.clientY);
    if (c === null) return;
    const line = lineCells(startCell.current, c);
    if (line) {
      if (line.length !== sel?.length) sfx.select(line.length);
      setSel(line);
    }
  };
  const up = useCallback(() => {
    const cells = sel;
    startCell.current = null;
    setSel(null);
    if (!cells || cells.length < 2 || over) return;
    const pl = match(puzzle, cells, new Set(foundRef.current));
    if (!pl) {
      setFlash({ n: performance.now(), ok: false, text: cells.map((c) => puzzle.grid[c]).join("") });
      sfx.back();
      return;
    }
    foundRef.current = [...foundRef.current, pl.word];
    setFound(foundRef.current);
    setFlash({ n: performance.now(), ok: true, text: `${pl.word} +${wordPoints(pl.word).points}` });
    if (foundRef.current.length === WORDS) sfx.solved();
    else sfx.correct(Math.min(5, foundRef.current.length - 1));
    if (foundRef.current.length === WORDS) {
      leftAtWin.current = Math.max(0, deadline.current - performance.now());
      setOver("won");
    }
  }, [sel, over, puzzle]);

  const centre = (c: number) => [((c % SIZE) + 0.5) * (100 / SIZE), (Math.floor(c / SIZE) + 0.5) * (100 / SIZE)] as const;
  const capsule = (cells: readonly number[], hue: number | null, key: string, cls: string) => {
    const [x1, y1] = centre(cells[0]!);
    const [x2, y2] = centre(cells[cells.length - 1]!);
    return <line key={key} x1={x1} y1={y1} x2={x2} y2={y2} className={cls} style={hue === null ? undefined : { stroke: `hsla(${hue}, 80%, 62%, 0.5)` }} />;
  };
  const foundCells = new Map<number, number>();
  found.forEach((w, i) => puzzle.placements.find((p) => p.word === w)!.cells.forEach((c) => foundCells.set(c, HUES[i % HUES.length]!)));
  const secs = Math.ceil(left / 1000);
  const score = found.reduce((a, w) => a + wordPoints(w).points, 0) + (over === "won" ? timeBonus(leftAtWin.current) : 0);

  return (
    <div className={s.game}>
      <GameHud
        round={found.length}
        rounds={WORDS}
        label="Found"
        prompt={over === "won" ? <span className={s.good}>All six! +{timeBonus(leftAtWin.current)} time bonus</span> : over === "time" ? "Time!" : puzzle.theme.name}
        score={score}
        timer={null}
      />
      <div className={s.clock} data-low={secs <= 15 || undefined}>
        <span className={s.bar} style={{ transform: `scaleX(${left / TIME_MS})` }} />
        <span className={`${s.secs} num`}>{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}</span>
      </div>

      <div className={s.layout}>
        <div className={s.board} data-over={over || undefined}>
          <div
            ref={gridRef}
            className={s.grid}
            style={{ gridTemplateColumns: `repeat(${SIZE}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${SIZE}, minmax(0, 1fr))` }}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={() => ((startCell.current = null), setSel(null))}
            data-testid="seek-grid"
          >
            {puzzle.grid.map((ch, c) => (
              <span key={c} className={s.cell} data-cell={c} data-found={foundCells.has(c) || undefined} data-sel={sel?.includes(c) || undefined} style={{ animationDelay: `${(c % SIZE) * 18 + Math.floor(c / SIZE) * 18}ms` }}>
                {ch}
              </span>
            ))}
          </div>
          <svg className={s.marks} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            {found.map((w, i) => capsule(puzzle.placements.find((p) => p.word === w)!.cells, HUES[i % HUES.length]!, w, s.found!))}
            {over === "time" && puzzle.placements.filter((p) => !found.includes(p.word)).map((p) => capsule(p.cells, null, `m${p.word}`, s.missed!))}
            {sel && sel.length > 1 && capsule(sel, null, "sel", s.sel!)}
          </svg>
          {flash && (
            <span key={flash.n} className={s.toast} data-ok={flash.ok}>
              {flash.text}
            </span>
          )}
        </div>
        <ul className={s.words} aria-label="Words to find">
          {puzzle.placements.map((p) => {
            const i = found.indexOf(p.word);
            return (
              <li key={p.word} data-found={i >= 0 || undefined} style={i >= 0 ? { ["--h" as string]: HUES[i % HUES.length] } : undefined}>
                {p.word}
                {i >= 0 && <Spark tone="good" sparks={8} spread={40} />}
              </li>
            );
          })}
        </ul>
      </div>
      <p className={s.hint}>Drag across a word, start to end. Words run across, down or diagonally, and two of them backwards.</p>
    </div>
  );
}
