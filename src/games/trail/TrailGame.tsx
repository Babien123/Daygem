"use client";

import { Spark } from "@/games/kit/Juice";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { cleared, COLS, createLayouts, failed, type Level, LIVES, ROWS } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Trail.module.css";

type Phase = "look" | "hidden" | "cleared" | "miss" | "over";
const PAUSE_MS = 900;

export function TrailGame({ seed, onFinish }: GameViewProps) {
  const layouts = useMemo(() => createLayouts(seed), [seed]);
  const [level, setLevel] = useState(0);
  const [phase, setPhase] = useState<Phase>("look");
  const [next, setNext] = useState(1);
  const [lives, setLives] = useState(LIVES);
  const [wrongCell, setWrongCell] = useState<number | null>(null);
  const [levels, setLevels] = useState<Level[]>([]);
  const levelsRef = useRef<Level[]>([]);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const cells = layouts[level]!;
  const count = cells.length;

  useEffect(() => {
    if (level === 0) gameStart.current = performance.now();
    setPhase("look");
    setNext(1);
    setWrongCell(null);
  }, [level]);

  const record = (l: Level) => {
    levelsRef.current = [...levelsRef.current, l];
    setLevels(levelsRef.current);
  };

  useEffect(() => {
    if (phase === "cleared") {
      const id = window.setTimeout(() => setLevel((l) => l + 1), PAUSE_MS);
      return () => window.clearTimeout(id);
    }
    if (phase === "miss") {
      // Same length again, fresh layout from the next level's cells.
      const id = window.setTimeout(() => {
        setPhase("look");
        setNext(1);
        setWrongCell(null);
      }, PAUSE_MS + 500);
      return () => window.clearTimeout(id);
    }
    if (phase === "over") {
      const id = window.setTimeout(() => {
        if (finished.current) return;
        finished.current = true;
        const all = levelsRef.current;
        onFinish({
          score: sumPoints(all),
          rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
          durationMs: Math.round(performance.now() - gameStart.current),
        });
      }, 2200);
      return () => window.clearTimeout(id);
    }
  }, [phase, onFinish]);

  const tap = useCallback(
    (cell: number) => {
      if (phase !== "look" && phase !== "hidden") return;
      const n = cells.indexOf(cell) + 1;
      if (n === 0) return; // empty cell
      if (n !== next) {
        setWrongCell(cell);
        sfx.wrong();
        record(failed(count));
        const left = lives - 1;
        setLives(left);
        setPhase(left > 0 ? "miss" : "over");
        return;
      }
      if (n === count) {
        sfx.levelUp();
        record(cleared(count));
        setNext(n + 1);
        setPhase("cleared");
        return;
      }
      setNext(n + 1);
      sfx.hit(n - 1);
      if (n === 1) setPhase("hidden");
    },
    [phase, cells, next, count, lives],
  );

  return (
    <div className={s.game}>
      <GameHud
        round={count}
        label="Numbers"
        prompt={phase === "look" ? "Start with 1" : phase === "hidden" ? `Next: ${next}` : phase === "cleared" ? "Perfect" : phase === "miss" ? "Wrong one, try again" : "Out of lives"}
        score={sumPoints(levels)}
        timer={null}
      />
      <div className={s.lives} role="img" aria-label={`${lives} lives left`}>
        {Array.from({ length: LIVES }, (_, i) => (
          <span key={i} className={s.life} data-on={i < lives} />
        ))}
      </div>
      <div className={s.board} data-phase={phase} style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }} key={`b${level}-${lives}`}>
        {phase === "cleared" && <Spark tone="great" sparks={18} spread={120} />}
        {Array.from({ length: COLS * ROWS }, (_, cell) => {
          const n = cells.indexOf(cell) + 1;
          const done = n > 0 && n < next;
          const reveal = phase === "miss" || phase === "over";
          const showNum = n > 0 && (phase === "look" || reveal || (phase === "cleared" && true));
          return n > 0 ? (
            <button
              key={cell}
              type="button"
              className={s.cell}
              data-done={done}
              data-hidden={!showNum && !done}
              data-wrong={cell === wrongCell}
              onPointerDown={(e) => {
                e.preventDefault();
                tap(cell);
              }}
              aria-label={showNum ? `Number ${n}` : "Hidden number"}
              style={{ animationDelay: `${(n - 1) * 25}ms` }}
            >
              {showNum || done ? n : ""}
            </button>
          ) : (
            <span key={cell} className={s.empty} />
          );
        })}
      </div>
      <p className={s.hint}>{phase === "look" ? "Memorise where the numbers are. They hide as soon as you tap 1." : `${count} numbers · ${levels.filter((l) => l.cleared).length} cleared`}</p>
    </div>
  );
}
