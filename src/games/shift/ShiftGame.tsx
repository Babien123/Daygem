"use client";

import { Spark } from "@/games/kit/Juice";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import type { GameViewProps } from "@/platform/types";
import { type Answer, COLORS, COLS, createScenes, type Item, ROUNDS, ROWS, scoreAnswer, type Shape } from "./logic";
import s from "./Shift.module.css";

type Phase = "ready" | "study" | "blink" | "find" | "result";
const FIND_MS = 9000;
const CHANGE_TEXT = { colour: "changed colour", shape: "changed shape", move: "moved", new: "was new" };

function ShapeSvg({ shape, color }: { shape: Shape; color: string }) {
  switch (shape) {
    case "circle":
      return <circle cx="12" cy="12" r="8.5" fill={color} />;
    case "square":
      return <rect x="4" y="4" width="16" height="16" rx="2.5" fill={color} />;
    case "triangle":
      return <path d="M12 3.5L21 19.5H3z" fill={color} />;
    case "diamond":
      return <path d="M12 2.5L21.5 12 12 21.5 2.5 12z" fill={color} />;
    case "ring":
      return <circle cx="12" cy="12" r="7" fill="none" stroke={color} strokeWidth="3.4" />;
    case "cross":
      return <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill={color} />;
  }
}

export function ShiftGame({ seed, onFinish }: GameViewProps) {
  const scenes = useMemo(() => createScenes(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [picked, setPicked] = useState<number | null>(null);
  const [results, setResults] = useState<Answer[]>([]);
  const resultsRef = useRef<Answer[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const sc = scenes[index]!;

  useEffect(() => {
    if (phase === "study") {
      if (!gameStart.current) gameStart.current = performance.now();
      const id = window.setTimeout(() => setPhase("blink"), sc.studyMs);
      return () => window.clearTimeout(id);
    }
    if (phase === "blink") {
      const id = window.setTimeout(() => {
        askedAt.current = performance.now();
        setPhase("find");
      }, 650);
      return () => window.clearTimeout(id);
    }
    if (phase === "find") {
      const id = window.setTimeout(() => answer(null), FIND_MS);
      return () => window.clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, index]);

  const answer = (id: number | null) => {
    if (phase !== "find") return;
    setPicked(id);
    const a = scoreAnswer(id === sc.target, performance.now() - askedAt.current, sc.before.length);
    resultsRef.current = [...resultsRef.current, a];
    setResults(resultsRef.current);
    setPhase("result");
  };

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      setIndex(index + 1);
      setPicked(null);
      setPhase("study");
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ perfect: all.every((a) => a.right), score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    if (phase !== "result") return;
    const id = window.setTimeout(next, picked === sc.target ? 1100 : 2000);
    return () => window.clearTimeout(id);
  }, [phase, next, picked, sc.target]);

  const items: Item[] = phase === "study" || phase === "ready" ? sc.before : phase === "blink" ? [] : sc.after;
  const ghost = phase === "result" && sc.change === "move" ? sc.before.find((x) => x.id === sc.target) : undefined;
  const res = phase === "result" ? results[index] : undefined;

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Scene"
        prompt={res ? <PointsLine points={res.points} parts={["150 spotted", `${res.speed} speed`, ...(sc.before.length > 5 ? [`${(sc.before.length - 5) * 10} busy`] : [])]} multiplier={1} missText={`The highlighted one ${CHANGE_TEXT[sc.change]}`} /> : phase === "study" ? "Remember the scene" : phase === "find" ? "What changed? Tap it" : phase === "ready" ? "Study, blink, spot" : ""}
        score={sumPoints(results)}
        timer={phase === "study" ? { key: `s${index}`, ms: sc.studyMs, tone: "accent" } : phase === "find" ? { key: `f${index}`, ms: FIND_MS } : null}
      />
      <div className={s.board} data-phase={phase} data-testid="shift-board" data-target={sc.target}>
        <div className={s.grid} style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${ROWS}, minmax(0, 1fr))` }}>
          {ghost && (
            <span className={s.ghost} style={{ gridColumn: (ghost.slot % COLS) + 1, gridRow: Math.floor(ghost.slot / COLS) + 1 }}>
              <svg viewBox="0 0 24 24">
                <ShapeSvg shape={ghost.shape} color="rgba(255,255,255,0.25)" />
              </svg>
            </span>
          )}
          {items.map((it) => (
            <button
              key={`${phase === "study" ? "b" : "a"}${it.id}`}
              type="button"
              className={s.item}
              data-id={it.id}
              data-state={phase === "result" ? (it.id === sc.target ? "target" : it.id === picked ? "wrong" : undefined) : undefined}
              style={{ gridColumn: (it.slot % COLS) + 1, gridRow: Math.floor(it.slot / COLS) + 1 }}
              disabled={phase !== "find"}
              onClick={() => answer(it.id)}
              aria-label={`${it.shape}`}
            >
            {phase === "result" && it.id === sc.target && res?.right && <Spark tone="good" sparks={10} spread={50} />}
              <svg viewBox="0 0 24 24">
                <ShapeSvg shape={it.shape} color={COLORS[it.color]!} />
              </svg>
            </button>
          ))}
        </div>
        {phase === "ready" && (
          <button type="button" className={s.start} onClick={() => setPhase("study")} autoFocus>
            Show the first scene
          </button>
        )}
      </div>
      <p className={s.hint}>One thing changes: a colour, a shape, a position, or something new appears.</p>
    </div>
  );
}
