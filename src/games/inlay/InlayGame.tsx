"use client";

import { type CSSProperties, type PointerEvent as RPointerEvent, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { HueId } from "@/components/play/palette";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { useQuizRounds } from "@/games/kit/spatial-quiz";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { type Cell, createPuzzles, fit, key, type Puzzle, PUZZLES, type Result, rotateN, scorePuzzle, sizeOf } from "./logic";
import { outline, Poly, PolyPaint } from "./Poly";
import s from "./Inlay.module.css";

/** The colour of each piece. They all stand out from the green board, and next to each other. */
const PIECES: readonly HueId[] = ["violet", "orange", "ice", "ruby", "gold", "orchid", "blue"];
const hueOf = (id: number) => PIECES[id % PIECES.length]!;

interface Placed {
  cells: Cell[];
  ox: number;
  oy: number;
}
interface Drag {
  id: number;
  cells: Cell[];
  /** Grab point inside the piece, in cells. */
  gx: number;
  gy: number;
  x: number;
  y: number;
  lift: number;
  /** Board square size in px when the drag started. */
  cell: number;
  moved: boolean;
  sx: number;
  sy: number;
  /** Where it came from, to put it back on a bad drop. */
  from: Placed | null;
}

/**
 * Two rows of pieces don't always fit in the tray, least of all when they are turned on end. Then they
 * are drawn a little smaller, and stay that size for the rest of the puzzle.
 */
function useTrayFit(puzzle: number, turns: readonly number[], placed: ReadonlyMap<number, Placed>) {
  const tray = useRef<HTMLDivElement>(null);
  const size = useRef({ where: "", by: 1 });
  const [resized, setResized] = useState(0);
  useEffect(() => {
    const onResize = () => setResized((n) => n + 1);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  useLayoutEffect(() => {
    const el = tray.current;
    if (!el) return;
    const where = `${puzzle} ${window.innerWidth}x${window.innerHeight}`;
    if (size.current.where !== where) size.current = { where, by: 1 };
    const pieces = [...el.children] as HTMLElement[];
    const draw = () => el.style.setProperty("--fit", String(size.current.by));
    const tall = () => Math.max(...pieces.map((x) => x.offsetTop + x.offsetHeight)) - Math.min(...pieces.map((x) => x.offsetTop));
    draw();
    // The air round the pieces may stick out, the pieces themselves may not.
    while (pieces.length && tall() > el.clientHeight + 8 && size.current.by > 0.55) {
      size.current.by *= 0.95;
      draw();
    }
  }, [puzzle, turns, placed, resized]);
  return tray;
}

export function InlayGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const puzzles = useMemo(() => createPuzzles(seed, difficulty), [seed, difficulty]);
  const [bursts, burst] = useBursts();
  const quiz = useQuizRounds<Result & { correct: boolean }>({ count: PUZZLES, roundMs: (i) => puzzles[i]!.ms, onTimeout: () => finishRef.current(true), onFinish });
  const { index, phase, answer: a } = quiz;
  const p: Puzzle = puzzles[index]!;
  const shape = useMemo(() => new Set(p.shape), [p]);

  // Per-puzzle state, reset during render when the puzzle changes.
  const [shown, setShown] = useState(index);
  const [turns, setTurns] = useState<number[]>(() => p.pieces.map(() => 0));
  const [placed, setPlaced] = useState<Map<number, Placed>>(() => new Map());
  const [selected, setSelected] = useState<number | null>(null);
  const [hover, setHover] = useState<Cell | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [took, setTook] = useState(0);
  if (shown !== index) {
    setShown(index);
    setTurns(p.pieces.map(() => 0));
    setPlaced(new Map());
    setSelected(null);
    setHover(null);
    setDrag(null);
  }

  const boardRef = useRef<HTMLDivElement>(null);
  const trayRef = useTrayFit(index, turns, placed);
  const dragRef = useRef<Drag | null>(null);
  const justDragged = useRef(false);

  const cellsOf = useCallback((id: number) => rotateN(p.pieces[id]!.cells, turns[id] ?? 0), [p, turns]);
  const used = useMemo(() => {
    const m = new Map<string, number>();
    for (const [id, pl] of placed) for (const [x, y] of pl.cells) m.set(key(x + pl.ox, y + pl.oy), id);
    return m;
  }, [placed]);
  const filled = used.size;

  const finish = useCallback(
    (timedOut: boolean) => {
      if (phase !== "ask") return;
      const ms = quiz.elapsed();
      const res = scorePuzzle(p, timedOut ? Math.min(filled, p.shape.length - 1) : filled, ms, quiz.streak());
      setTook(ms);
      quiz.record({ ...res, correct: res.solved });
      dragRef.current = null;
      setDrag(null);
      setSelected(null);
      if (timedOut) sfx.timeUp();
      else burst({ x: 50, y: 50, tone: res.multiplier > 1.15 ? "great" : "good", sparks: 16, spread: 90 });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [phase, p, filled, quiz.record],
  );
  const finishRef = useRef(finish);
  finishRef.current = finish;

  // Filled exactly: done.
  useEffect(() => {
    if (phase === "ask" && filled === p.shape.length) finish(false);
  }, [filled, p, phase, finish]);

  const place = useCallback(
    (id: number, cells: Cell[], ox: number, oy: number) => {
      if (!fit(shape, used, cells, ox, oy, id)) return false;
      setPlaced((m) => new Map(m).set(id, { cells, ox, oy }));
      setSelected(null);
      sfx.place();
      return true;
    },
    [shape, used],
  );

  const lift = (id: number) => {
    setPlaced((m) => {
      const n = new Map(m);
      n.delete(id);
      return n;
    });
    sfx.back();
  };

  const turn = (id: number) => {
    setTurns((t) => t.map((v, i) => (i === id ? (v + 1) % 4 : v)));
    sfx.flip();
  };

  /** Board cell under a screen point (fractional). */
  const boardPoint = (x: number, y: number) => {
    const b = boardRef.current?.getBoundingClientRect();
    if (!b) return null;
    return { cx: ((x - b.left) / b.width) * p.cols, cy: ((y - b.top) / b.height) * p.rows, cell: b.width / p.cols };
  };
  const dropSpot = (d: Drag) => {
    const bp = boardPoint(d.x, d.y - d.lift);
    if (!bp) return null;
    return { ox: Math.round(bp.cx - d.gx), oy: Math.round(bp.cy - d.gy) };
  };

  // Window listeners while a drag is live.
  useEffect(() => {
    if (!drag) return;
    const move = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const moved = d.moved || Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6;
      if (moved && !d.moved && d.from) lift(d.id);
      const nd = { ...d, x: e.clientX, y: e.clientY, moved };
      dragRef.current = nd;
      setDrag(nd);
    };
    const up = () => {
      const d = dragRef.current;
      dragRef.current = null;
      setDrag(null);
      if (!d || !d.moved) return;
      justDragged.current = true;
      window.setTimeout(() => (justDragged.current = false), 0);
      const spot = dropSpot(d);
      if (spot && place(d.id, d.cells, spot.ox, spot.oy)) return;
      // A miss from the board goes back to the tray.
      setSelected(d.id);
      sfx.back();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag !== null, place]);

  const startDrag = (e: RPointerEvent, id: number, gx: number, gy: number, from: Placed | null) => {
    if (phase !== "ask" || e.button > 0) return;
    const d: Drag = { id, cells: from ? from.cells : cellsOf(id), gx, gy, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, lift: e.pointerType === "touch" ? 46 : 0, cell: boardPoint(0, 0)?.cell ?? 48, moved: false, from };
    dragRef.current = d;
    setDrag(d);
  };

  const onTrayDown = (e: RPointerEvent<HTMLButtonElement>, id: number) => {
    // Measure from the (untransformed) button and the svg's layout width, so a grab during the
    // quarter-turn animation still lands under the finger. (Its height has unseen room in it.)
    const b = e.currentTarget.getBoundingClientRect();
    const el = e.currentTarget.querySelector("svg")!;
    const [w, h] = sizeOf(cellsOf(id));
    const cell = (el.clientWidth || el.getBoundingClientRect().width) / w;
    const clamp = (v: number, m: number) => Math.min(m, Math.max(0, v));
    startDrag(e, id, clamp((e.clientX - (b.left + b.width / 2)) / cell + w / 2, w), clamp((e.clientY - (b.top + b.height / 2)) / cell + h / 2, h), null);
  };
  const onTrayClick = (id: number) => {
    if (justDragged.current || phase !== "ask") return;
    if (selected === id) turn(id);
    else {
      setSelected(id);
      sfx.select(id);
    }
  };

  const onCellDown = (e: RPointerEvent, x: number, y: number) => {
    const id = used.get(key(x, y));
    if (id === undefined) return;
    const pl = placed.get(id)!;
    const bp = boardPoint(e.clientX, e.clientY);
    if (!bp) return;
    startDrag(e, id, bp.cx - pl.ox, bp.cy - pl.oy, pl);
  };
  const onCellClick = (x: number, y: number) => {
    if (justDragged.current || phase !== "ask") return;
    const id = used.get(key(x, y));
    if (id !== undefined) {
      lift(id);
      setSelected(id);
      return;
    }
    if (selected === null) return;
    const cells = cellsOf(selected);
    const [ax, ay] = cells[0]!;
    if (!place(selected, cells, x - ax, y - ay)) sfx.wrong();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "reveal") {
        if (e.key === "Enter") quiz.next();
        return;
      }
      const n = Number(e.key);
      if (n >= 1 && n <= p.pieces.length && !placed.has(n - 1)) {
        setSelected(n - 1);
        sfx.select(n);
      }
      if ((e.key === "r" || e.key === "R" || e.key === " ") && selected !== null) {
        e.preventDefault();
        turn(selected);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Ghost: where a drag (or the selected piece under the mouse) would land.
  let ghost: { cells: Cell[]; ox: number; oy: number; ok: boolean; id: number } | null = null;
  if (phase === "ask") {
    if (drag?.moved) {
      const spot = dropSpot(drag);
      if (spot) ghost = { cells: drag.cells, ...spot, ok: !!fit(shape, used, drag.cells, spot.ox, spot.oy, drag.id), id: drag.id };
    } else if (!drag && selected !== null && hover) {
      const cells = cellsOf(selected);
      const [ax, ay] = cells[0]!;
      ghost = { cells, ox: hover[0] - ax, oy: hover[1] - ay, ok: !!fit(shape, used, cells, hover[0] - ax, hover[1] - ay, selected), id: selected };
    }
    if (ghost && !ghost.cells.some(([x, y]) => shape.has(key(x + ghost!.ox, y + ghost!.oy)))) ghost = null;
  }

  const solvedView = phase === "reveal" && a?.solved;
  const missView = phase === "reveal" && !a?.solved;
  const shapeCells = useMemo(() => p.shape.map((k2) => k2.split(",").map(Number) as unknown as Cell), [p]);
  const recess = useMemo(() => outline(shapeCells, -0.07, 0.24), [shapeCells]);

  return (
    <div className={s.game} data-testid="inlay" data-phase={phase} data-round={index} data-solution={JSON.stringify(p.pieces.map((pc) => ({ id: pc.id, turns: pc.turns, home: pc.home })))}>
      <GameHud
        round={index + 1}
        rounds={PUZZLES}
        label="Puzzle"
        prompt={
          phase === "ask" ? (
            "Fill the silhouette"
          ) : a?.solved ? (
            <PointsLine points={a.points} parts={["120 filled", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <PointsLine points={a?.points ?? 0} parts={[`${a?.filled} of ${p.shape.length} filled`]} multiplier={1} missText="Time's up" />
          )
        }
        score={quiz.score}
        timer={phase === "ask" ? { key: `t${index}`, ms: p.ms } : null}
      />

      <PolyPaint hues={PIECES} />
      <div className={`${k.duo} ${s.duo}`}>
        <div className={`${k.stage} ${s.stage}`} data-tone={solvedView ? "right" : missView ? "wrong" : "idle"}>
          <div className={`${k.fit} ${s.fit}`} style={{ "--ratio": p.cols / p.rows } as CSSProperties}>
          <div
            ref={boardRef}
            className={s.board}
            key={`b${index}`}
            style={{ "--cols": p.cols, "--rows": p.rows } as CSSProperties}
            onPointerLeave={() => setHover(null)}
            data-testid="inlay-board"
            data-cols={p.cols}
            data-rows={p.rows}
          >
            <svg viewBox={`0 0 ${p.cols} ${p.rows}`} className={s.svg} aria-hidden>
              <g className={s.silhouette}>
                <path d={recess} transform="translate(0 0.07)" className={s.lip} />
                <path d={recess} className={s.hollow} />
                <path d={recess} transform="translate(0 0.1)" clipPath="url(#inlay-hollow)" className={s.floor} />
                <clipPath id="inlay-hollow">
                  <path d={recess} />
                </clipPath>
                {shapeCells.map(([x, y]) => (
                  <rect key={key(x, y)} x={x + 0.07} y={y + 0.07} width={0.86} height={0.86} rx={0.17} className={s.square} />
                ))}
              </g>
              {(missView ? [] : [...placed]).map(([id, pl]) => (
                <g key={id} className={s.placed} data-solved={solvedView || undefined} style={{ animationDelay: solvedView ? `${id * 70}ms` : undefined }}>
                  <Poly cells={pl.cells} hue={hueOf(id)} ox={pl.ox} oy={pl.oy} />
                </g>
              ))}
              {ghost && (
                <g className={s.ghost}>
                  <Poly cells={ghost.cells} hue={ghost.ok ? hueOf(ghost.id) : "ruby"} ox={ghost.ox} oy={ghost.oy} flat />
                  {!ghost.ok && <path d={outline(ghost.cells)} transform={`translate(${ghost.ox} ${ghost.oy})`} className={s.no} />}
                </g>
              )}
              {missView &&
                p.pieces.map((pc) => (
                  <g key={`sol${pc.id}`} className={s.solution} style={{ animationDelay: `${200 + pc.id * 130}ms` }}>
                    <Poly cells={pc.home} hue={hueOf(pc.id)} />
                  </g>
                ))}
            </svg>
            <div className={s.cells}>
              {Array.from({ length: p.cols * p.rows }, (_, i) => {
                const x = i % p.cols;
                const y = Math.floor(i / p.cols);
                if (!shape.has(key(x, y))) return <span key={i} />;
                const id = used.get(key(x, y));
                return (
                  <button
                    key={i}
                    type="button"
                    className={s.cell}
                    data-cell={key(x, y)}
                    data-piece={id}
                    aria-label={`Square ${x + 1}, ${y + 1}${id !== undefined ? `, piece ${id + 1}` : ", empty"}`}
                    disabled={phase !== "ask"}
                    onPointerDown={(e) => onCellDown(e, x, y)}
                    onPointerEnter={(e) => e.pointerType === "mouse" && setHover([x, y])}
                    onClick={() => onCellClick(x, y)}
                  />
                );
              })}
            </div>
          </div>
          </div>
          <Bursts bursts={bursts} />
        </div>

        <div>
          <p className={`${k.hint} ${s.ask}`}>
            <span className={s.count} data-full={solvedView || undefined}>
              <b>{filled}</b> of {p.shape.length}
            </span>
            {phase === "ask" ? (selected !== null ? "Drop it in, or tap again to turn it." : "Drag a piece in. Tap a piece to turn it.") : a?.solved ? "Filled exactly." : "One way it fits:"}
          </p>
          <div className={s.tray} ref={trayRef} data-testid="inlay-tray" data-count={p.pieces.length}>
            {p.pieces.map((pc) => {
              if (placed.has(pc.id)) return null;
              // While dragged out, keep its slot (hidden) so nothing reflows under the pointer.
              const away = !!drag?.moved && drag.id === pc.id;
              const cells = cellsOf(pc.id);
              const [w, h] = sizeOf(cells);
              // The number hangs on the last square of the top row: there may be nothing in the corner itself.
              const gap = w - 1 - Math.max(...cells.filter(([, y]) => y === 0).map(([x]) => x));
              return (
                <button
                  key={pc.id}
                  type="button"
                  className={s.piece}
                  data-testid="inlay-piece"
                  data-id={pc.id}
                  data-turns={turns[pc.id]}
                  data-selected={selected === pc.id || undefined}
                  style={away ? { visibility: "hidden" } : undefined}
                  disabled={phase !== "ask"}
                  aria-label={`Piece ${pc.id + 1}${selected === pc.id ? ", picked: tap to turn" : ""}`}
                  onPointerDown={(e) => onTrayDown(e, pc.id)}
                  onClick={() => onTrayClick(pc.id)}
                >
                  <svg viewBox={`0 0 ${w} ${h}`} style={{ width: `calc(var(--tc) * var(--fit, 1) * ${w})`, height: `calc(var(--tc) * var(--fit, 1) * ${h})` }} className={s.trayTurn} key={turns[pc.id]}>
                    <Poly cells={cells} hue={hueOf(pc.id)} />
                    <path d={outline(cells, 0)} className={s.picked} />
                  </svg>
                  <span className={`${k.keycap} ${s.num}`} style={{ "--gap": gap } as CSSProperties}>
                    {pc.id + 1}
                  </span>
                </button>
              );
            })}
            {solvedView && <span className={`${k.read} ${s.done}`}>{(took / 1000).toFixed(1)} s</span>}
          </div>
          <div className={s.foot}>
            {phase === "ask" ? (
              <>
                <button type="button" className={k.quiet} onClick={() => selected !== null && turn(selected)} disabled={selected === null} data-testid="inlay-turn">
                  <span className={s.turnIcon} aria-hidden>
                    ↻
                  </span>
                  Turn
                  <span className={k.keycap}>R</span>
                </button>
                <button
                  type="button"
                  className={k.quiet}
                  onClick={() => {
                    setPlaced(new Map());
                    sfx.back();
                  }}
                  disabled={!placed.size}
                >
                  Clear board
                </button>
              </>
            ) : (
              <button type="button" className={k.next} onClick={quiz.next} ref={focusNoScroll} data-testid="next">
                {index + 1 < PUZZLES ? "Next puzzle" : "See results"} →
              </button>
            )}
          </div>
        </div>
      </div>

      {drag?.moved && (
        <svg
          className={s.floating}
          aria-hidden
          viewBox={`0 0 ${sizeOf(drag.cells)[0]} ${sizeOf(drag.cells)[1]}`}
          style={{
            left: drag.x - drag.gx * drag.cell,
            top: drag.y - drag.lift - drag.gy * drag.cell,
            width: sizeOf(drag.cells)[0] * drag.cell,
            height: sizeOf(drag.cells)[1] * drag.cell,
          }}
        >
          <Poly cells={drag.cells} hue={hueOf(drag.id)} />
        </svg>
      )}
    </div>
  );
}
