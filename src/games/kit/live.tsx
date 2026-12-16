"use client";

import { createContext, useContext, useEffect } from "react";

/** The platform listens to a game's running score (for the ghost duel bar). Games don't need to know. */
export const LiveScoreContext = createContext<((score: number) => void) | null>(null);

export function useReportScore(score: number) {
  const report = useContext(LiveScoreContext);
  useEffect(() => {
    report?.(score);
  }, [report, score]);
}
