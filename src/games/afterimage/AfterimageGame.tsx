"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createPatterns, LIVES, type LevelResult, scoreLevel, SHOW_MS, STRIKES_PER_LEVEL } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Afterimage.module.css";

type Phase = "ready" | "show" | "recall" | "cleared" | "failed" | "over";
const LEAD_MS = 650;

export function AfterimageGame({ seed, onFinish }: GameViewProps) {
  const patterns = useMemo(() => createPatterns(seed), [seed]);
  const [level, setLevel] = useState(1);
  const [attempt, setAttempt] = useState(0); // 0 = first try at this level, 1+ = retries after a lost life
  const [phase, setPhase] = useState<Phase>("ready");
  const [hits, setHits] = useState<number[]>([]);
  const [misses, setMisses] = useState<number[]>([]);
  const [lives, setLives] = useState(LIVES);
  const [results, setResults] = useState<LevelResult[]>([]);
  const resultsRef = useRef<LevelResult[]>([]);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const p = patterns[Math.min(attempt, patterns.length - 1)]![level - 1]!;

  useEffect(() => {
    if (!gameStart.current) gameStart.current = performance.now();
    setHits([]);
    setMisses([]);
    setPhase("ready");
    const a = window.setTimeout(() => {
      setPhase("show");
      sfx.flip();
    }, LEAD_MS);
    const b = window.setTimeout(() => setPhase("recall"), LEAD_MS + SHOW_MS);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [level, attempt]);

  const record = (r: LevelResult) => {
    resultsRef.current = [...resultsRef.current, r];
    setResults(resultsRef.current);
  };

  useEffect(() => {
    if (phase === "cleared") {
      const id = window.setTimeout(() => {
        setLevel((l) => l + 1);
        setAttempt(0);
      }, 900);
      return () => window.clearTimeout(id);
    }
    if (phase === "failed") {
      const id = window.setTimeout(() => setAttempt((a) => a + 1), 1500);
      return () => window.clearTimeout(id);
    }
    if (phase === "over") {
      const id = window.setTimeout(() => {
        if (finished.current) return;
        finished.current = true;
        const all = resultsRef.current;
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
      if (phase !== "recall" || hits.includes(cell) || misses.includes(cell)) return;
      if (p.tiles.includes(cell)) {
        const next = [...hits, cell];
        setHits(next);
        sfx.hit(next.length);
        if (next.length === p.tiles.length) {
          sfx.levelUp();
          record(scoreLevel(p, misses.length, true));
          setPhase("cleared");
        }
        return;
      }
      const nextMiss = [...misses, cell];
      setMisses(nextMiss);
      sfx.wrong();
      if (nextMiss.length >= STRIKES_PER_LEVEL) {
        record(scoreLevel(p, nextMiss.length, false));
        const left = lives - 1;
        setLives(left);
        setPhase(left > 0 ? "failed" : "over");
      }
    },
    [phase, hits, misses, p, lives],
  );

  const cleared = results.filter((r) => r.cleared).length;
  const prompt =
    phase === "ready" ? "Watch" : phase === "show" ? "Remember" : phase === "recall" ? `Tap the ${p.tiles.length} tiles · ${p.tiles.length - hits.length} left` : phase === "cleared" ? "Perfect recall" : phase === "failed" ? "Three misses · life lost" : "Out of lives";

  return (
    <div className={s.game}>
      <GameHud round={level} label="Level" prompt={prompt} score={sumPoints(results)} timer={phase === "show" ? { key: `s${level}-${attempt}`, ms: SHOW_MS, tone: "accent" } : null} />
      <div className={s.status}>
        <div className={s.lives} role="img" aria-label={`${lives} lives left`}>
          {Array.from({ length: LIVES }, (_, i) => (
            <span key={i} className={s.life} data-on={i < lives} />
          ))}
        </div>
        <div className={s.strikes} aria-label={`${misses.length} of ${STRIKES_PER_LEVEL} misses`}>
          {Array.from({ length: STRIKES_PER_LEVEL }, (_, i) => (
            <span key={i} className={s.strike} data-on={i < misses.length}>
              ✕
            </span>
          ))}
        </div>
      </div>
      <div className={s.board} data-phase={phase} data-testid="afterimage-board" key={`${level}-${attempt}`}>
        <div className={s.grid} style={{ gridTemplateColumns: `repeat(${p.size}, 1fr)` }}>
          {Array.from({ length: p.size * p.size }, (_, cell) => {
            const inPattern = p.tiles.includes(cell);
            const state = misses.includes(cell)
              ? "miss"
              : hits.includes(cell)
                ? "hit"
                : phase === "show" && inPattern
                  ? "lit"
                  : (phase === "failed" || phase === "over") && inPattern
                    ? "missed"
                    : phase === "cleared"
                      ? "rest"
                      : "off";
            return (
              <button
                key={cell}
                type="button"
                className={s.tile}
                data-state={state}
                data-pattern={inPattern || undefined}
                onPointerDown={(e) => {
                  e.preventDefault();
                  tap(cell);
                }}
                aria-label={`Tile ${cell + 1}`}
                style={{ ["--d" as string]: `${((cell % p.size) + Math.floor(cell / p.size)) * 28}ms` }}
              >
                <span className={s.inner}>
                  <span className={s.front} />
                  <span className={s.back} />
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <p className={s.hint}>
        {cleared > 0 ? `${cleared} level${cleared === 1 ? "" : "s"} cleared · ` : ""}Three wrong taps in a level costs a life. The grid grows as you go.
      </p>
    </div>
  );
}
