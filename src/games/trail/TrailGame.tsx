"use client";

import { type CSSProperties, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { BigTitle } from "@/games/pairs/toys";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { cleared, COLS, createLayouts, failed, type Level, LIVES, ROWS } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Trail.module.css";

type Phase = "look" | "hidden" | "cleared" | "miss" | "over";
const PAUSE_MS = 900;

/** The middle of a cell, counted in cells. On a tall screen the board lies on its side: 5 across and 8 down. */
function middle(cell: number, tall: boolean) {
  const r = Math.floor(cell / COLS) + 0.5;
  const c = (cell % COLS) + 0.5;
  return tall ? ([r, c] as const) : ([c, r] as const);
}

/** The trail itself: dots that run on from number to number as you tap them. */
function Dots({ cells, tapped, tall }: { cells: number[]; tapped: number; tall: boolean }) {
  const steps = [];
  for (let n = 1; n < tapped; n++) {
    const [ax, ay] = middle(cells[n - 1]!, tall);
    const [bx, by] = middle(cells[n]!, tall);
    const length = Math.hypot(bx - ax, by - ay);
    const dots = Math.max(1, Math.floor((length - 0.8) / 0.19));
    const from = (length - (dots - 1) * 0.19) / 2;
    steps.push(
      <g key={n}>
        {Array.from({ length: dots }, (_, i) => {
          const at = (from + i * 0.19) / length;
          return <circle key={i} cx={ax + (bx - ax) * at} cy={ay + (by - ay) * at} r="0.052" style={{ animationDelay: `${(i / dots) * 220}ms` }} />;
        })}
      </g>,
    );
  }
  return (
    <svg viewBox={tall ? `0 0 ${ROWS} ${COLS}` : `0 0 ${COLS} ${ROWS}`} className={s.dots} data-tall={tall || undefined} aria-hidden>
      {steps}
    </svg>
  );
}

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

  useLayoutEffect(() => {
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

  const reveal = phase === "miss" || phase === "over";

  return (
    <div className={s.game}>
      <GameHud
        round={count}
        label="Numbers"
        prompt={phase === "look" ? "Start with 1" : phase === "hidden" ? `Next: ${next}` : phase === "cleared" ? "Perfect" : phase === "miss" ? "Wrong one, try again" : "Out of lives"}
        score={sumPoints(levels)}
        lives={{ left: lives, total: LIVES }}
      />
      <div className={`${k.fit} ${s.fit}`}>
        <div className={s.board} data-phase={phase} style={{ "--long": COLS, "--short": ROWS } as CSSProperties} key={`b${level}-${lives}`}>
          <div className={s.grid}>
            <Dots cells={cells} tapped={next - 1} tall={false} />
            <Dots cells={cells} tapped={next - 1} tall />
            {Array.from({ length: COLS * ROWS }, (_, cell) => {
              const n = cells.indexOf(cell) + 1;
              if (n === 0) return <span key={cell} className={s.empty} />;
              const done = n < next;
              const showNum = phase === "look" || reveal || phase === "cleared";
              const look = cell === wrongCell ? "wrong" : reveal && n === next ? "answer" : phase === "cleared" ? "won" : done ? "done" : showNum ? "number" : "blank";
              return (
                <button
                  key={cell}
                  type="button"
                  className={s.cell}
                  data-look={look}
                  data-first={(phase === "look" && n === 1) || undefined}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    tap(cell);
                  }}
                  aria-label={showNum ? `Number ${n}` : "Hidden number"}
                  style={{ "--i": n - 1, "--of": count } as CSSProperties}
                >
                  {/* The key turns the tile over when its number goes or comes back. */}
                  <span key={look === "blank" ? "blank" : "face"} className={s.face} data-digits={n > 9 ? 2 : 1}>
                    {(showNum || done) && n}
                  </span>
                  {n === next - 1 && phase === "hidden" && <Spark tone="great" sparks={7} spread={44} />}
                </button>
              );
            })}
          </div>
          {phase === "cleared" && <Spark tone="great" sparks={18} spread={190} />}
          {phase === "cleared" && (
            <BigTitle won sub={`${count} numbers`}>
              +{levels[levels.length - 1]!.points.toLocaleString("en-US")}
            </BigTitle>
          )}
        </div>
      </div>
      <div className={s.under}>
        <p className={k.hint}>{phase === "look" ? "Memorise where the numbers are. They hide as soon as you tap 1." : `${count} numbers · ${levels.filter((l) => l.cleared).length} cleared`}</p>
      </div>
    </div>
  );
}
