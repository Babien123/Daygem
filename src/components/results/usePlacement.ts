"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AskRange, BoardRange } from "@/platform/board-range";
import { rememberRank } from "@/platform/day-ranks";
import type { BoardPlacement, Placement } from "@/platform/rank";
import { boardAfterFinish, placementFromBoard, SERVER_SYNC } from "@/platform/server-sync";

/** How long the screen waits for the server before showing the local place instead. */
export const SERVER_WAIT_MS = 4000;

/** The finished run whose place we want. `daily`: a game of today's set, whose place the home cards show too. */
export interface RankedRun {
  seed: string;
  gameId: string;
  variant: string;
  puzzle: number;
  daily: boolean;
}

/**
 * The placement to show for a finished run, from the best source available:
 *   1. the game's real board (once the run has reached the server), for the chosen range
 *   2. `local`: your league on this daily, this run among your own, or the ghost duel
 * The local one shows after at most four seconds; if the server answers later it takes over quietly.
 */
export function usePlacement(run: RankedRun | null, local: Placement | null) {
  const ask = !!run && SERVER_SYNC;
  const [boards, setBoards] = useState<Partial<Record<BoardRange, BoardPlacement>>>({});
  const [range, setRange] = useState<BoardRange>("day");
  const [waiting, setWaiting] = useState(ask);
  const [loading, setLoading] = useState(false);
  /** "review" or "flagged" when the server didn't put the run on the board. */
  const [heldBack, setHeldBack] = useState<string | null>(null);
  /** The range asked for last: a slower answer to an earlier tap must not take over. "auto" until a tab is tapped. */
  const wanted = useRef<AskRange>("auto");
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const load = useCallback(
    async (ask: AskRange): Promise<BoardRange | null> => {
      if (!run) return null;
      const b = await boardAfterFinish(run.seed, { gameId: run.gameId, variant: run.variant, puzzle: run.puzzle, range: ask });
      if (!alive.current || !b) return null;
      const r = b.range ?? "day";
      if (b.run && b.run.status !== "counted") setHeldBack(b.run.status);
      const p = placementFromBoard(b);
      if (!p) return null;
      if (r === "day" && run.daily) rememberRank(run.puzzle, run.gameId, { rank: p.rank, players: p.players });
      setBoards((prev) => ({ ...prev, [r]: p }));
      return r;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [run?.seed, run?.gameId, run?.variant, run?.puzzle, run?.daily],
  );

  useEffect(() => {
    if (!ask) return;
    setWaiting(true);
    const give = window.setTimeout(() => setWaiting(false), SERVER_WAIT_MS);
    void load("auto").then((r) => {
      if (!alive.current) return;
      if (r && wanted.current === "auto") setRange(r);
      setWaiting(false);
      // The home cards and the share text use today's place, whichever board opened.
      if (r && r !== "day") void load("day");
    });
    return () => window.clearTimeout(give);
  }, [ask, load]);

  const choose = useCallback(
    (r: BoardRange) => {
      wanted.current = r;
      if (boards[r]) {
        setLoading(false);
        return setRange(r);
      }
      setLoading(true);
      void load(r).then((ok) => {
        if (!alive.current || wanted.current !== r) return;
        setLoading(false);
        if (ok) setRange(r);
      });
    },
    [boards, load],
  );
  /** Reads the shown board again, e.g. after picking a name. */
  const refresh = useCallback(() => {
    setBoards((prev) => ({ [range]: prev[range], ...(prev.day ? { day: prev.day } : {}) }));
    void load(range);
    if (range !== "day") void load("day");
  }, [load, range]);

  const day = boards.day ?? null;
  return { placement: (boards[range] ?? day ?? (waiting ? null : local)) as Placement | null, day, waiting: waiting && !boards[range] && !day, loading, range, choose, refresh, heldBack };
}
