"use client";

import { useEffect, useState } from "react";
import { fetchBoard, SERVER_SYNC } from "./server-sync";

/**
 * Your place in each of today's games, for the cards on the home screen. Only ever real numbers from
 * the server's board; the last known ones are kept for the session so a card doesn't flicker empty.
 */
export interface KnownRank {
  rank: number;
  players: number;
}

const KEY = "daygem:ranks";
const k = (puzzle: number, gameId: string) => `${puzzle}:${gameId}`;

function read(): Record<string, KnownRank> {
  try {
    const v: unknown = JSON.parse(window.sessionStorage.getItem(KEY) ?? "{}");
    return v && typeof v === "object" ? (v as Record<string, KnownRank>) : {};
  } catch {
    return {};
  }
}

export function rememberRank(puzzle: number, gameId: string, r: KnownRank): void {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify({ ...read(), [k(puzzle, gameId)]: r }));
  } catch {
    /* ignore */
  }
}

/** Ranks for these finished dailies, by game id. Empty until known. */
export function useDayRanks(puzzle: number | undefined, gameIds: readonly string[]): Record<string, KnownRank> {
  const [ranks, setRanks] = useState<Record<string, KnownRank>>({});
  const ids = gameIds.join(",");
  useEffect(() => {
    if (puzzle === undefined || !ids) return;
    const list = ids.split(",");
    const cached = read();
    const known: Record<string, KnownRank> = {};
    for (const id of list) if (cached[k(puzzle, id)]) known[id] = cached[k(puzzle, id)]!;
    setRanks(known);
    if (!SERVER_SYNC) return;
    let live = true;
    for (const id of list) {
      void fetchBoard("game", puzzle, id).then((b) => {
        if (!live || !b?.me) return;
        const r = { rank: b.me.rank, players: b.players };
        rememberRank(puzzle, id, r);
        setRanks((prev) => ({ ...prev, [id]: r }));
      });
    }
    return () => {
      live = false;
    };
  }, [puzzle, ids]);
  return ranks;
}

/** Your place on today's whole-set board, once the set is done. Null until (and unless) the server knows. */
export function useDayBoard(puzzle: number | undefined, enabled: boolean): KnownRank | null {
  const [rank, setRank] = useState<KnownRank | null>(null);
  useEffect(() => {
    if (puzzle === undefined || !enabled || !SERVER_SYNC) return;
    let live = true;
    void fetchBoard("daily", puzzle).then((b) => {
      if (live && b?.me) setRank({ rank: b.me.rank, players: b.players });
    });
    return () => {
      live = false;
    };
  }, [puzzle, enabled]);
  return rank;
}
