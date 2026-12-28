"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type Hue, HUES, paint } from "@/components/play/palette";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { SprintClock } from "@/games/kit/numbersKit";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createPuzzle, lineCells, match, SIZE, TIME_MS, timeBonus, wordPoints, WORDS } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Seek.module.css";

/** One colour per word, in the order you find them. The words you never found are amber. */
const COLOURS = ["gold", "pink", "ice", "orchid", "ember", "teal"] as const;
const MISSED: Hue = HUES.amber;
const BAD: Hue = HUES.ruby;
const LIVE: Hue = { ...HUES.lime, a: "#a4ea4c", b: "#4fae2c" };

/** Middle of a letter's place, in shares of the board. */
const centre = (c: number) => [((c % SIZE) + 0.5) * (100 / SIZE), (Math.floor(c / SIZE) + 0.5) * (100 / SIZE)] as const;

export function SeekGame({ seed, onFinish }: GameViewProps) {
  const puzzle = useMemo(() => createPuzzle(seed), [seed]);
  const [found, setFound] = useState<string[]>([]);
  const [sel, setSel] = useState<number[] | null>(null);
  const [left, setLeft] = useState(TIME_MS);
  const [over, setOver] = useState<"won" | "time" | null>(null);
  const [flash, setFlash] = useState<{ n: number; x: number; y: number; text: string } | null>(null);
  const [slip, setSlip] = useState<{ n: number; cells: number[] } | null>(null);
  const [bursts, burst] = useBursts();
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
      // Twenty steps a second look the same on a bar this slow, and spare the phone two thirds of the work.
      setLeft(Math.max(0, Math.ceil(t / 50) * 50));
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
  /** The line snaps to the nearest of the eight directions, so a finger doesn't have to be exact. */
  const move = (e: React.PointerEvent) => {
    const from = startCell.current;
    const box = gridRef.current?.getBoundingClientRect();
    if (from === null || !box) return;
    const ax = from % SIZE;
    const ay = Math.floor(from / SIZE);
    const dx = ((e.clientX - box.left) / box.width) * SIZE - 0.5 - ax;
    const dy = ((e.clientY - box.top) / box.height) * SIZE - 0.5 - ay;
    const turn = (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI) / 4;
    const ux = Math.round(Math.cos(turn));
    const uy = Math.round(Math.sin(turn));
    const room = (at: number, step: number) => (step > 0 ? SIZE - 1 - at : step < 0 ? at : SIZE);
    const n = Math.max(0, Math.min(Math.round((dx * ux + dy * uy) / (ux * ux + uy * uy)), room(ax, ux), room(ay, uy)));
    const line = lineCells(from, (ay + uy * n) * SIZE + ax + ux * n);
    if (!line || (line.length === sel?.length && line[line.length - 1] === sel[sel.length - 1])) return;
    if (line.length !== sel?.length) sfx.select(line.length);
    setSel(line);
  };
  const up = useCallback(() => {
    const cells = sel;
    startCell.current = null;
    setSel(null);
    if (!cells || cells.length < 2 || over) return;
    const pl = match(puzzle, cells, new Set(foundRef.current));
    if (!pl) {
      setSlip({ n: performance.now(), cells });
      sfx.back();
      return;
    }
    foundRef.current = [...foundRef.current, pl.word];
    setFound(foundRef.current);
    const [x1, y1] = centre(pl.cells[0]!);
    const [x2, y2] = centre(pl.cells[pl.cells.length - 1]!);
    const x = (x1 + x2) / 2;
    const y = (y1 + y2) / 2;
    setFlash({ n: performance.now(), x: Math.min(80, Math.max(20, x)), y: Math.max(24, y), text: `+${wordPoints(pl.word).points}` });
    for (const [bx, by] of [[x1, y1], [x, y], [x2, y2]] as const) burst({ x: bx, y: by, tone: "great", sparks: 8, spread: 52 });
    if (foundRef.current.length === WORDS) sfx.solved();
    else sfx.correct(Math.min(5, foundRef.current.length - 1));
    if (foundRef.current.length === WORDS) {
      leftAtWin.current = Math.max(0, deadline.current - performance.now());
      setOver("won");
    }
  }, [sel, over, puzzle, burst]);

  /** A thick glowing tube over the letters, as on the cover: edge, body and a line of light. */
  const capsule = (cells: readonly number[], hue: Hue, key: string, kind: "found" | "missed" | "live" | "slip", wait = 0) => {
    const [x1, y1] = centre(cells[0]!);
    const [x2, y2] = centre(cells[cells.length - 1]!);
    const len = Math.hypot(x2 - x1, y2 - y1);
    // The light lies on the side that faces up.
    const [nx, ny] = len ? [((y2 - y1) / len) * 3.1, ((x1 - x2) / len) * 3.1] : [0, -3.1];
    const up = ny > 0 ? -1 : 1;
    const line = { x1, y1, x2, y2 };
    return (
      <g key={key} className={s.capsule} data-kind={kind} style={{ animationDelay: `${wait}ms` }}>
        {kind === "live" && <line {...line} stroke={hue.a} className={s.glow} />}
        <line {...line} stroke={hue.lo} strokeWidth="9" transform="translate(0 0.9)" />
        <line {...line} stroke={hue.b} strokeWidth="9" />
        <line {...line} stroke={hue.a} strokeWidth="7" transform="translate(0 -0.7)" />
        <line x1={x1 + nx * up} y1={y1 + ny * up} x2={x2 + nx * up} y2={y2 + ny * up} stroke="#fff" strokeWidth="0.6" opacity="0.8" />
        {kind === "live" && <circle cx={x2} cy={y2} r="2.1" fill="#fff" opacity="0.5" />}
      </g>
    );
  };
  const cellsOf = (w: string) => puzzle.placements.find((p) => p.word === w)!.cells;
  // A found letter hops as its tube is drawn over it.
  const foundCells = new Map<number, number>();
  found.forEach((w) => cellsOf(w).forEach((c, i) => foundCells.has(c) || foundCells.set(c, i)));
  const missed = over === "time" ? puzzle.placements.filter((p) => !found.includes(p.word)) : [];
  const shownCells = new Set([...foundCells.keys(), ...missed.flatMap((p) => p.cells)]);
  const score = found.reduce((a, w) => a + wordPoints(w).points, 0) + (over === "won" ? timeBonus(leftAtWin.current) : 0);

  return (
    <div className={s.game}>
      <GameHud
        round={found.length}
        rounds={WORDS}
        label="Found"
        prompt={
          over === "won" ? (
            <span className={s.good}>All six! +{timeBonus(leftAtWin.current)} time bonus</span>
          ) : over === "time" ? (
            "Time!"
          ) : (
            <span className={s.theme}>
              <small>Theme</small> {puzzle.theme.name}
            </span>
          )
        }
        score={score}
      />
      <SprintClock left={left} total={TIME_MS} />

      <div className={`${k.duo} ${s.play}`}>
        <div className={k.fit}>
          <div className={`${k.stage} ${s.board}`} data-over={over || undefined}>
            <div className={s.table}>
              <svg className={s.marks} viewBox="0 0 100 100" aria-hidden>
                {found.map((w, i) => capsule(cellsOf(w), HUES[COLOURS[i % COLOURS.length]!], w, "found"))}
                {missed.map((p, i) => capsule(p.cells, MISSED, `m${p.word}`, "missed", i * 160))}
                {slip && !sel && capsule(slip.cells, BAD, `s${slip.n}`, "slip")}
                {sel && capsule(sel, LIVE, "sel", "live")}
              </svg>
              <div
                ref={gridRef}
                className={s.grid}
                onPointerDown={down}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={() => ((startCell.current = null), setSel(null))}
                data-testid="seek-grid"
              >
                {puzzle.grid.map((ch, c) => (
                  <span key={c} className={s.cell} data-cell={c} data-found={shownCells.has(c) || undefined} data-sel={sel?.includes(c) || undefined} style={{ ["--wait" as string]: `${foundCells.has(c) ? foundCells.get(c)! * 42 : (c % SIZE) * 20 + Math.floor(c / SIZE) * 20}ms` }}>
                    {ch}
                  </span>
                ))}
              </div>
              <Bursts bursts={bursts} />
              {flash && (
                <span key={flash.n} className={s.gain} style={{ left: `${flash.x}%`, top: `${flash.y}%` }} aria-hidden>
                  {flash.text}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className={s.side}>
          <ul className={s.words} aria-label="Words to find">
            {puzzle.placements.map((p) => {
              const i = found.indexOf(p.word);
              return (
                <li key={p.word} data-found={i >= 0 || undefined} data-missed={(over === "time" && i < 0) || undefined} style={i >= 0 ? paint(COLOURS[i % COLOURS.length]!) : undefined}>
                  {p.word}
                  {i >= 0 && (
                    <svg className={s.tick} viewBox="0 0 16 16" aria-hidden>
                      <path d="M3 8.6l3.3 3.3L13 4.8" />
                    </svg>
                  )}
                </li>
              );
            })}
          </ul>
          <p className={`${k.hint} ${s.hint}`}>Drag across a word. They run across, down and diagonally, and two of them backwards.</p>
        </div>
      </div>
    </div>
  );
}
