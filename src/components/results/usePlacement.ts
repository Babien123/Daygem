"use client";

import { useEffect, useState } from "react";
import { rememberRank } from "@/platform/day-ranks";
import type { Placement } from "@/platform/rank";
import { placementAfterFinish, SERVER_SYNC } from "@/platform/server-sync";

/** How long the screen waits for the server before showing the local place instead. */
export const SERVER_WAIT_MS = 4000;

/**
 * The placement to show for a finished run, from the best source available:
 *   1. today's real board (dailies, once the run has reached the server)
 *   2. `local`: your league on this daily, or this run among your own (free play), or the ghost duel
 * The local one shows after at most four seconds; if the server answers later it takes over quietly.
 */
export function usePlacement(daily: { gameId: string; puzzle: number } | null, local: Placement | null): { placement: Placement | null; waiting: boolean; fromServer: boolean } {
  const ask = !!daily && SERVER_SYNC;
  const [server, setServer] = useState<Placement | null>(null);
  const [waiting, setWaiting] = useState(ask);
  const gameId = daily?.gameId;
  const puzzle = daily?.puzzle;
  useEffect(() => {
    if (!ask || !gameId || puzzle === undefined) return;
    let live = true;
    const give = window.setTimeout(() => live && setWaiting(false), SERVER_WAIT_MS);
    void placementAfterFinish(gameId, puzzle).then((p) => {
      if (!live) return;
      if (p) {
        rememberRank(puzzle, gameId, { rank: p.rank, players: p.players });
        setServer(p);
      }
      setWaiting(false);
    });
    return () => {
      live = false;
      window.clearTimeout(give);
    };
  }, [ask, gameId, puzzle]);
  return { placement: server ?? (waiting ? null : local), waiting: waiting && !server, fromServer: !!server };
}
