"use client";

import { useRef } from "react";
import type { GameViewProps } from "@/platform/types";
import { usePuzzleRun } from "./logic-kit";
import type { PuzzleScore } from "./logic-score";

/**
 * `usePuzzleRun` that also reports `perfect` to the platform: true when every puzzle was solved
 * and `clean(result)` holds for each (default: no mistakes, hints or wrong verdicts).
 */
export function usePerfectPuzzleRun<R extends PuzzleScore>(count: number, onFinish: GameViewProps["onFinish"], clean: (r: R) => boolean = (r) => r.mistakes === 0) {
  const all = useRef<R[]>([]);
  const run = usePuzzleRun<R>(count, (o) => onFinish({ ...o, perfect: all.current.length === count && all.current.every((r) => r.solved && clean(r)) }));
  const record = (r: R) => {
    all.current = [...all.current, r];
    run.record(r);
  };
  return { ...run, record };
}
