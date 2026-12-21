"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { BOARDS, type BoardResult, centuryLabel, createBoards, scoreBoard, SIZE, tilePoints } from "./logic";
import s from "./Epochs.module.css";

type Phase = "play" | "done";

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
    (row: number, col: number) => {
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
      const nextPlaced = [...placed, active.name];
      setPlaced(nextPlaced);
      setChosen(null);
      setFlash(null);
      const pts = tilePoints(n);
      setLast({ key: flashKey.current, name: active.name, born: active.born, pts });
      burst({ x: ((col + 1.5) / (SIZE + 1)) * 100, y: ((row + 1.6) / (SIZE + 1)) * 100, tone: n === 1 ? "great" : "good", sparks: n === 1 ? 10 : 5, spread: 40 });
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
    [phase, active, b, placed, tries, burst],
  );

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
      Where does <b className={s.who}>{active.name}</b> go?
    </span>
  ) : null;
  if (flash && phase === "play") prompt = <span className={s.bad}>Not there. Try another square.</span>;
  else if (last && phase === "play")
    prompt = (
      <span>
        <b className={s.good}>+{last.pts}</b> {last.name}, born {last.born}
      </span>
    );
  if (r)
    prompt = <PointsLine points={r.points} parts={[`${r.placed} placed`, `${r.speed} speed`]} multiplier={1} silent />;

  const at = (row: number, col: number) => b.tiles.find((t) => t.row === row && t.col === col)!;

  return (
    <div className={s.game} data-testid="epochs" data-phase={phase} data-board={index}>
      <GameHud round={index + 1} rounds={BOARDS} label="Board" prompt={prompt} score={live} timer={null} />
      <div className={s.grid} key={`g${index}`} role="grid" aria-label="Fields by century of birth">
        <span className={s.corner}>
          <span>Born in the</span>
        </span>
        {b.centuries.map((c) => (
          <span key={c} className={s.colHead}>
            {centuryLabel(c)}
          </span>
        ))}
        {b.fields.map((field, row) => (
          <div key={field} className={s.row} role="row">
            <span className={s.rowHead}>{field}</span>
            {b.centuries.map((c, col) => {
              const t = at(row, col);
              const done = placed.includes(t.name);
              const bad = flash && flash.row === row && flash.col === col;
              return (
                <button
                  key={`${c}`}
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
                    <span className={s.placed} key={`p${t.name}`}>
                      <span className={s.pname}>{t.name}</span>
                      <span className={s.year}>{t.born}</span>
                    </span>
                  ) : bad ? (
                    <span key={flash.key} className={s.cross} aria-hidden>
                      ✕
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        ))}
        <Bursts bursts={bursts} />
      </div>
      {phase === "play" ? (
        <div className={s.tray} key={`t${index}`} aria-label="Names to place">
          {tray.map((t, k) => (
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
              onClick={() => {
                sfx.select(k);
                setChosen(t.name);
              }}
              aria-pressed={t === active}
            >
              <span key={flash?.name === t.name ? flash.key : 0} className={s.tileText}>
                {t.name}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className={s.after}>
          <p className={s.summary}>
            {r && r.misses === 0 ? "Clean board: every name first time." : `${r?.misses} wrong square${r?.misses === 1 ? "" : "s"} on the way.`}
          </p>
          <button type="button" className={s.next} onClick={next} ref={focusNoScroll}>
            {index + 1 < BOARDS ? "Next board" : "See results"}
          </button>
        </div>
      )}
    </div>
  );
}
