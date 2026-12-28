"use client";

import { type CSSProperties, memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Beside } from "@/games/headcount/beside";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { clockStep, FloatGain, SprintClock } from "@/games/kit/observation-fx";
import { sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import toys from "@/games/pairs/toys.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createLevels, type Find, type Level, scoreFind, SETTINGS, tileColors } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Tint.module.css";

/** How many of the shades you have found lie on the tray. */
const TRAY = 12;

export function TintGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const levels = useMemo(() => createLevels(seed, difficulty), [seed, difficulty]);
  const { timeMs: TIME_MS, penaltyMs: PENALTY_MS } = SETTINGS[difficulty];
  const [i, setI] = useState(0);
  const [finds, setFinds] = useState<Find[]>([]);
  const [left, setLeft] = useState(TIME_MS);
  const [wrong, setWrong] = useState<{ cell: number; n: number } | null>(null);
  const [over, setOver] = useState(false);
  const findsRef = useRef<Find[]>([]);
  const deadline = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const lv = levels[Math.min(i, levels.length - 1)]!;
  const shades = useMemo(() => levels.map(tileColors), [levels]);
  const [bursts, addBurst] = useBursts();
  const [gain, setGain] = useState<{ x: number; y: number; n: number; text: string; good: boolean } | null>(null);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const all = findsRef.current;
    onFinish({
      score: sumPoints(all),
      rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
      durationMs: Math.round(performance.now() - gameStart.current),
    });
  }, [onFinish]);

  useEffect(() => {
    gameStart.current = performance.now();
    deadline.current = performance.now() + TIME_MS;
    let raf = 0;
    const tick = () => {
      const t = deadline.current - performance.now();
      setLeft(clockStep(t));
      if (t <= 0) {
        sfx.timeUp();
        setOver(true);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(finish, 2200);
    return () => window.clearTimeout(id);
  }, [over, finish]);

  const tap = (cell: number) => {
    if (over) return;
    // The middle of the tile, in % of the board.
    const x = (((cell % lv.size) + 0.5) / lv.size) * 92 + 4;
    const y = ((Math.floor(cell / lv.size) + 0.5) / lv.size) * 92 + 4;
    if (cell === lv.odd) {
      const find = scoreFind(lv.level);
      findsRef.current = [...findsRef.current, find];
      addBurst({ x, y, tone: "great", sparks: 14, spread: 80 });
      setGain((g) => ({ x: Math.min(88, Math.max(12, x)), y: Math.max(14, y), n: (g?.n ?? 0) + 1, text: `+${find.points}`, good: true }));
      sfx.hit(i);
      setFinds(findsRef.current);
      setWrong(null);
      if (i + 1 >= levels.length) setOver(true);
      else setI(i + 1);
      return;
    }
    deadline.current -= PENALTY_MS;
    sfx.wrong();
    setWrong((w) => ({ cell, n: (w?.n ?? 0) + 1 }));
    setGain((g) => ({ x: Math.min(88, Math.max(12, x)), y: Math.max(14, y), n: (g?.n ?? 0) + 1, text: penalty, good: false }));
  };
  // The grid is drawn once per level, not each time the clock moves.
  const tapRef = useRef(tap);
  useEffect(() => {
    tapRef.current = tap;
  });
  const onTap = useCallback((cell: number) => tapRef.current(cell), []);

  const penaltySecs = PENALTY_MS / 1000;
  const penalty = `−${penaltySecs}s`;
  const colours = shades[lv.level - 1]!;

  return (
    <div className={s.game}>
      <GameHud round={lv.level} label="Level" prompt={over ? (finds.length >= levels.length ? "You found them all" : "Time!") : "Find the odd shade"} score={sumPoints(finds)} />
      <SprintClock left={left} total={TIME_MS} flash={wrong ? { text: penalty, n: wrong.n } : null} />
      <div className={k.duo}>
        <div className={k.fit}>
          <div className={`${k.stage} ${s.board}`} data-over={over || undefined} style={{ "--shade": colours.base, "--ground": colours.ground, "--deep": colours.deep } as CSSProperties}>
            <Grid key={`grid${lv.level}`} lv={lv} colours={colours} over={over} wrong={wrong} onTap={onTap} />
            <Bursts bursts={bursts} />
            {gain && <FloatGain key={`gain${gain.n}`} x={gain.x} y={gain.y} text={gain.text} tone={gain.good ? "big" : "bad"} />}
          </div>
        </div>
        <Beside
          hint={
            <span>
              {finds.length > 0 && (
                <span className={s.found}>
                  {finds.length} found<span className={s.dot}> · </span>
                </span>
              )}
              Every find makes the grid bigger and the difference smaller. Wrong taps cost {penaltySecs} second{penaltySecs === 1 ? "" : "s"}.
            </span>
          }
        >
          <Tray finds={finds} shades={shades} />
        </Beside>
      </div>
    </div>
  );
}

type Shades = ReturnType<typeof tileColors>;

/**
 * The tiles. Their colours are the game, so each face is one flat colour, drawn as a picture: phones that force dark pages
 * repaint light backgrounds, but not pictures. Edge and gleam are the same on every tile and tell nothing.
 */
const Grid = memo(function Grid({ lv, colours: { base, odd, deep }, over, wrong, onTap }: { lv: Level; colours: Shades; over: boolean; wrong: { cell: number; n: number } | null; onTap: (cell: number) => void }) {
  const side = halfway(base, deep);
  return (
    <div className={s.grid} style={{ "--n": lv.size } as CSSProperties} data-testid="tint-grid">
      {Array.from({ length: lv.size * lv.size }, (_, cell) => (
        <button
          key={cell}
          type="button"
          className={s.tile}
          data-odd={(over && cell === lv.odd) || undefined}
          data-wrong={(wrong?.cell === cell && wrong.n) || undefined}
          data-answer={cell === lv.odd ? "1" : undefined}
          style={{ animationDelay: `${(cell % lv.size) * 18 + Math.floor(cell / lv.size) * 18}ms` }}
          onPointerDown={(e) => {
            e.preventDefault();
            onTap(cell);
          }}
          aria-label={`Tile ${cell + 1}`}
        >
          <svg viewBox="0 0 100 100" className={toys.keeps} aria-hidden>
            <rect y="11" width="100" height="97" rx="19" fill={deep} />
            <rect y="7" width="100" height="95" rx="19" fill={side} />
            <rect width="100" height="97" rx="19" fill={cell === lv.odd ? odd : base} />
            <path d="M2.4 19 Q2.4 2.4 19 2.4 H81 Q97.6 2.4 97.6 19" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
          </svg>
        </button>
      ))}
    </div>
  );
});

/** The side of a tile: between its colour and the shadow under it. */
function halfway(a: string, b: string): string {
  return `rgb(${[1, 3, 5].map((at) => Math.round((parseInt(a.slice(at, at + 2), 16) + parseInt(b.slice(at, at + 2), 16)) / 2)).join(", ")})`;
}

/** The shades you have told apart, as chips split between the two: the latest dozen. */
function Tray({ finds, shades }: { finds: Find[]; shades: Shades[] }) {
  const from = Math.max(0, finds.length - TRAY);
  return (
    <div className={s.tray} aria-hidden>
      {Array.from({ length: TRAY }, (_, i) => {
        const f = finds[from + i];
        const c = f && shades[f.level - 1]!;
        return (
          <span key={f ? `f${f.level}` : `e${i}`} className={s.chip} data-full={f ? true : undefined}>
            {c && (
              <svg viewBox="0 0 20 20" className={toys.keeps}>
                <rect width="20" height="20" rx="5.5" fill={c.base} />
                <path d="M20 5.5 V14.5 Q20 20 14.5 20 H5.5 Q2.8 20 1.4 18.4 L18.4 1.4 Q20 2.8 20 5.5 Z" fill={c.odd} />
              </svg>
            )}
          </span>
        );
      })}
    </div>
  );
}
