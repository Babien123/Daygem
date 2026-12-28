"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Judged } from "@/games/kit/estimationScore";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";

/**
 * Round bookkeeping shared by the third-wave estimation games (Fulcrum, Lob, Ripple, Carom, Pack):
 * which round we're on, the judged marks so far, the combo streak, and finishing exactly once.
 * Each game keeps its own phases (aim, fly, reveal...) on top of this.
 */
export function useEstimationRounds<M extends Judged>(total: number, onFinish: GameViewProps["onFinish"]) {
  const [index, setIndex] = useState(0);
  const [marks, setMarks] = useState<M[]>([]);
  const marksRef = useRef<M[]>([]);
  const gameStart = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    gameStart.current = performance.now();
  }, []);

  /** Consecutive kept rounds so far, for the combo. */
  const streak = useCallback(() => streakOf(marksRef.current, (x) => x.kept), []);

  const record = useCallback((m: M) => {
    marksRef.current = [...marksRef.current, m];
    setMarks(marksRef.current);
  }, []);

  /** Go to the next round. Returns false (after reporting the result once) when the game is over. */
  const advance = useCallback(() => {
    if (marksRef.current.length < total) {
      setIndex(marksRef.current.length);
      return true;
    }
    if (!finished.current) {
      finished.current = true;
      const all = marksRef.current;
      onFinish({
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
        perfect: all.every((x) => x.kept),
      });
    }
    return false;
  }, [total, onFinish]);

  return { index, marks, marksRef, streak, record, advance, score: sumPoints(marks), current: marks[index] as M | undefined };
}

/** "2.4% short", "dead on": signed error text for verdict badges. */
export function signedText(v: number, unit: string, neg: string, pos: string, digits = 1) {
  const a = Math.abs(v);
  if (a < 0.5 * 10 ** -digits) return "dead on";
  return `${a.toFixed(digits)}${unit} ${v < 0 ? neg : pos}`;
}

/** A pointer position in the units of an SVG, or of a turned group inside it (null if it isn't laid out). */
export function svgPoint(svg: SVGGraphicsElement | null, clientX: number, clientY: number): { x: number; y: number } | null {
  const m = svg?.getScreenCTM();
  if (!svg || !m) return null;
  const p = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
  return { x: p.x, y: p.y };
}
