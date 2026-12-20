"use client";

import { dateKeyOf } from "@/platform/daily";
import { useHydrated, useResults } from "@/platform/hooks";
import { isNewGame } from "@/platform/new-games";
import s from "./NewBadge.module.css";

/**
 * "New" on a game card: only for recently launched games (new-games.ts) that this device hasn't
 * played yet, so it disappears once you've tried it. Renders nothing on the server.
 */
export function NewBadge({ gameId, placement = "card" }: { gameId: string; placement?: "card" | "tile" | "inline" }) {
  const hydrated = useHydrated();
  const results = useResults();
  if (!hydrated || !isNewGame(gameId, dateKeyOf(new Date()))) return null;
  if (results.some((r) => r.gameId === gameId)) return null;
  return (
    <span className={s.badge} data-placement={placement} data-testid={`new-${gameId}`}>
      New
    </span>
  );
}
