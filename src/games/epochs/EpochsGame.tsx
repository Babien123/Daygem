"use client";

import { type CSSProperties, type PointerEvent, type ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { type HueId, paint } from "@/components/play/palette";
import { Drawing, type Picture } from "@/games/earlier/Picture";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import type { Field } from "./data";
import { BOARDS, type BoardResult, centuryLabel, createBoards, scoreBoard, SIZE, tilePoints } from "./logic";
import s from "./Epochs.module.css";

type Phase = "play" | "done";

/** Every field has its own sign and its own colour along its row. */
const FIELD: Record<Field, { picture: Picture; hue: HueId }> = {
  Artist: { picture: "palette", hue: "pink" },
  Composer: { picture: "music", hue: "violet" },
  Writer: { picture: "book", hue: "teal" },
  Scientist: { picture: "flask", hue: "indigo" },
  Explorer: { picture: "compass", hue: "orange" },
  Philosopher: { picture: "owl", hue: "ice" },
  Royal: { picture: "crown", hue: "ruby" },
};

/** Letters in the whole name and in its longest word: what decides how large it can be written. */
const measure = (name: string) => ({ "--len": name.length, "--word": Math.max(...name.split(/[ -]/).map((w) => w.length)) }) as CSSProperties;

/** A name in its square. It flies there from where it was let go in the tray. */
function Placed({ name, born, at, from }: { name: string; born: number; at: number; from?: DOMRect }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !from || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const to = el.getBoundingClientRect();
    const start = `translate(${from.left + from.width / 2 - to.left - to.width / 2}px, ${from.top + from.height / 2 - to.top - to.height / 2}px) scale(${from.width / to.width}, ${from.height / to.height})`;
    el.animate([{ transform: start }, { transform: "scale(1.1)", offset: 0.72 }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(0.3, 0, 0.3, 1)" });
    // Only on the way in: `from` is where the tile was at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <span ref={ref} className={`${k.tile} ${s.placed}`} data-tone="good" style={{ ...measure(name), "--at": at } as CSSProperties}>
      <span className={s.pname}>{name}</span>
      <span className={s.year}>{born}</span>
    </span>
  );
}

export function EpochsGame({ seed, onFinish }: GameViewProps) {
  const boards = useMemo(() => createBoards(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("play");
  /** tries per tile name; a tile is placed once it is in `placed` */
  const [tries, setTries] = useState<Record<string, number>>({});
  const [placed, setPlaced] = useState<string[]>([]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [flash, setFlash] = useState<{ key: number; row: number; col: number; name: string } | null>(null);
  const [last, setLast] = useState<{ key: number; name: string; born: number; pts: number } | null>(null);
  const [results, setResults] = useState<BoardResult[]>([]);
  const resultsRef = useRef<BoardResult[]>([]);
  const boardStart = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const flashKey = useRef(0);
  const [bursts, burst] = useBursts();
  const root = useRef<HTMLDivElement>(null);
  /** where each name lay when it was placed */
  const left = useRef<Record<string, DOMRect>>({});
  const drag = useRef<{ name: string; el: HTMLElement; id: number; x: number; y: number; on: boolean; over: HTMLElement | null } | null>(null);
  const b = boards[index]!;

  useEffect(() => {
    gameStart.current = performance.now();
  }, []);
  useEffect(() => {
    boardStart.current = performance.now();
  }, [index]);

  const tray = b.tiles.filter((t) => !placed.includes(t.name));
  const active = tray.find((t) => t.name === chosen) ?? tray[0] ?? null;

  const drop = useCallback(
    (row: number, col: number, name?: string) => {
      const active = tray.find((t) => t.name === (name ?? chosen)) ?? tray[0];
      if (phase !== "play" || !active) return;
      if (b.tiles.some((t) => placed.includes(t.name) && t.row === row && t.col === col)) return;
      const n = (tries[active.name] ?? 0) + 1;
      const nextTries = { ...tries, [active.name]: n };
      setTries(nextTries);
      flashKey.current += 1;
      if (active.row !== row || active.col !== col) {
        sfx.wrong();
        setFlash({ key: flashKey.current, row, col, name: active.name });
        return;
      }
      const tile = [...(root.current?.querySelectorAll<HTMLElement>("[data-name]") ?? [])].find((el) => el.dataset.name === active.name);
      if (tile) left.current[active.name] = tile.getBoundingClientRect();
      const nextPlaced = [...placed, active.name];
      setPlaced(nextPlaced);
      setChosen(null);
      setFlash(null);
      const pts = tilePoints(n);
      setLast({ key: flashKey.current, name: active.name, born: active.born, pts });
      burst({ x: ((col + 1.5) / (SIZE + 1)) * 100, y: ((row + 1.6) / (SIZE + 1)) * 100, tone: n === 1 ? "great" : "good", sparks: n === 1 ? 12 : 5, spread: 70, label: `+${pts}` });
      if (nextPlaced.length < b.tiles.length) {
        sfx.place();
        return;
      }
      const r = scoreBoard(b.tiles.map((t) => nextTries[t.name] ?? 1), performance.now() - boardStart.current);
      resultsRef.current = [...resultsRef.current, r];
      setResults(resultsRef.current);
      setPhase("done");
      sfx.solved();
    },
    [phase, tray, chosen, b, placed, tries, burst],
  );

  // A name can be dragged to its square as well as tapped into it.
  const lift = (e: PointerEvent<HTMLButtonElement>, name: string) => {
    if (phase !== "play" || e.button > 0) return;
    setChosen(name);
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { name, el: e.currentTarget, id: e.pointerId, x: e.clientX, y: e.clientY, on: false, over: null };
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const x = e.clientX - d.x;
    const y = e.clientY - d.y;
    if (!d.on) {
      if (Math.hypot(x, y) < 9) return;
      d.on = true;
      d.el.dataset.drag = "";
      root.current!.dataset.lifted = "";
    }
    d.el.style.transform = `translate(${x}px, ${y}px) scale(1.08) rotate(${Math.max(-7, Math.min(7, x / 24))}deg)`;
    const cell = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-state=open], [data-state=wrong]") ?? null;
    if (cell === d.over) return;
    d.over?.removeAttribute("data-over");
    cell?.setAttribute("data-over", "");
    d.over = cell;
  };
  const release = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.on) return;
    if (d.over && e.type === "pointerup") drop(Number(d.over.dataset.row), Number(d.over.dataset.col), d.name);
    d.over?.removeAttribute("data-over");
    delete d.el.dataset.drag;
    delete root.current!.dataset.lifted;
    d.el.style.transform = "";
  };

  const next = useCallback(() => {
    if (index + 1 < BOARDS) {
      setIndex(index + 1);
      setTries({});
      setPlaced([]);
      setChosen(null);
      setFlash(null);
      setLast(null);
      setPhase("play");
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ perfect: all.every((r) => r.misses === 0), score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "done" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, next]);

  const r = phase === "done" ? results[index] : undefined;
  const live = sumPoints(results) + (phase === "play" ? b.tiles.filter((t) => placed.includes(t.name)).reduce((t, x) => t + tilePoints(tries[x.name] ?? 1), 0) : 0);

  let prompt: ReactNode = active ? (
    <span>
      Where does <b className={s.good}>{active.name}</b> go?
    </span>
  ) : null;
  if (flash && phase === "play") prompt = <Miss silent>Not there. Try another square.</Miss>;
  else if (last && phase === "play")
    prompt = (
      <span>
        <b className={s.good}>+{last.pts}</b> {last.name}, born {last.born}
      </span>
    );
  if (r)
    prompt = <PointsLine points={r.points} parts={[`${r.placed} placed`, `${r.speed} speed`]} multiplier={1} silent />;

  const at = (row: number, col: number) => b.tiles.find((t) => t.row === row && t.col === col)!;
  const full = (tiles: typeof b.tiles) => tiles.every((t) => placed.includes(t.name)) || undefined;

  return (
    <div className={s.game} data-testid="epochs" data-phase={phase} data-board={index} ref={root}>
      <GameHud round={index + 1} rounds={BOARDS} label="Board" prompt={prompt} score={live} />
      <div className={k.duo}>
        <div className={s.frame}>
          <div className={s.grid} key={`g${index}`} role="grid" aria-label="Fields by century of birth">
            <span className={s.corner}>Born in the</span>
            {b.centuries.map((c, col) => (
              <span key={c} className={`${k.tile} ${s.colHead}`} data-full={full(b.tiles.filter((t) => t.col === col))}>
                {centuryLabel(c)}
              </span>
            ))}
            {b.fields.map((field, row) => (
              <div key={field} className={s.row} role="row" style={paint(FIELD[field].hue)}>
                <span className={s.rowHead} data-long={field.length > 9 || undefined} data-full={full(b.tiles.filter((t) => t.row === row))}>
                  <Drawing of={FIELD[field].picture} />
                  {field}
                </span>
                {b.centuries.map((c, col) => {
                  const t = at(row, col);
                  const done = placed.includes(t.name);
                  const bad = flash && flash.row === row && flash.col === col;
                  return (
                    <button
                      key={bad ? `${c}-${flash.key}` : c}
                      type="button"
                      role="gridcell"
                      className={s.cell}
                      data-testid="epochs-cell"
                      data-row={row}
                      data-col={col}
                      data-state={done ? "filled" : bad ? "wrong" : "open"}
                      disabled={done || phase !== "play"}
                      onClick={() => drop(row, col)}
                      aria-label={done ? `${field}, ${centuryLabel(c)}: ${t.name}` : `${field}, born in the ${centuryLabel(c)}`}
                    >
                      {done ? (
                        <Placed name={t.name} born={t.born} at={row + col} from={left.current[t.name]} />
                      ) : bad ? (
                        <svg className={s.cross} viewBox="0 0 30 30" aria-hidden>
                          <path d="M7 7l16 16M23 7L7 23" />
                        </svg>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ))}
            <Bursts bursts={bursts} />
          </div>
        </div>
        <div className={s.side}>
          {phase === "play" ? (
            <div className={s.tray} key={`t${index}`} aria-label="Names to place">
              {b.tiles.map((t, i) => {
                const place = { "--i": i, "--place": `${Math.floor(i / 3) + 1} / ${(i % 3) + 1}` } as CSSProperties;
                if (placed.includes(t.name)) return <span key={t.name} className={s.hole} style={place} aria-hidden />;
                return (
                  <button
                    key={t.name}
                    type="button"
                    className={s.tile}
                    data-testid="epochs-tile"
                    data-name={t.name}
                    data-row={t.row}
                    data-col={t.col}
                    data-active={t === active || undefined}
                    data-shake={(flash?.name === t.name && t === active) || undefined}
                    style={{ ...place, ...measure(t.name) }}
                    onPointerDown={(e) => lift(e, t.name)}
                    onPointerMove={move}
                    onPointerUp={release}
                    onPointerCancel={release}
                    onClick={() => {
                      sfx.select(i);
                      setChosen(t.name);
                    }}
                    aria-pressed={t === active}
                  >
                    <span key={flash?.name === t.name ? flash.key : 0} className={s.tileText}>
                      {t.name}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className={s.after}>
              <p className={s.summary}>{r && r.misses === 0 ? "Clean board: every name first time." : `${r?.misses} wrong square${r?.misses === 1 ? "" : "s"} on the way.`}</p>
              <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
                {index + 1 < BOARDS ? "Next board" : "See results"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
