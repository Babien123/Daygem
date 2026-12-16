"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createLevels, css, type Find, scoreFind, SETTINGS } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Tint.module.css";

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
      setLeft(Math.max(0, t));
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
    if (cell === lv.odd) {
      findsRef.current = [...findsRef.current, scoreFind(lv.level)];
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
  };

  const base = css(lv.l, lv.c, lv.h);
  const odd = css(lv.l + lv.delta, lv.c, lv.h);
  const secs = Math.ceil(left / 1000);

  return (
    <div className={s.game}>
      <GameHud round={lv.level} label="Level" prompt={over ? (finds.length >= levels.length ? "You found them all" : "Time!") : "Find the odd shade"} score={sumPoints(finds)} timer={null} />
      <div className={s.clock} data-low={secs <= 10 || undefined}>
        <span className={s.bar} style={{ transform: `scaleX(${left / TIME_MS})` }} />
        <span className={`${s.secs} num`}>{secs}s</span>
        {wrong && (
          <span key={wrong.n} className={s.penalty}>
            −2s
          </span>
        )}
      </div>
      <div className={s.board} data-over={over || undefined} style={{ ["--glow" as string]: base }}>
        <div className={s.grid} key={lv.level} style={{ gridTemplateColumns: `repeat(${lv.size}, 1fr)` }} data-testid="tint-grid">
          {Array.from({ length: lv.size * lv.size }, (_, cell) => (
            <button
              key={cell}
              type="button"
              className={s.tile}
              data-odd={(over && cell === lv.odd) || undefined}
              data-wrong={(wrong?.cell === cell && wrong.n) || undefined}
              data-answer={cell === lv.odd ? "1" : undefined}
              style={{ background: cell === lv.odd ? odd : base, animationDelay: `${(cell % lv.size) * 18 + Math.floor(cell / lv.size) * 18}ms` }}
              onPointerDown={(e) => {
                e.preventDefault();
                tap(cell);
              }}
              aria-label={`Tile ${cell + 1}`}
            />
          ))}
        </div>
      </div>
      <p className={s.hint}>
        {finds.length ? `${finds.length} found · ` : ""}Every find makes the grid bigger and the difference smaller. Wrong taps cost 2 seconds.
      </p>
    </div>
  );
}
