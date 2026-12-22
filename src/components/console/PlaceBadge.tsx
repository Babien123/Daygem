"use client";

import { usePlaces } from "@/platform/places-store";
import s from "./PlaceBadge.module.css";

/**
 * Your all-time place in a game, on its poster: "#4", or a gold crown where you lead. Nothing for a
 * game you haven't a score in. Sits in the poster's top-left corner (the parent is position: relative).
 */
export function PlaceBadge({ gameId, small = false }: { gameId: string; small?: boolean }) {
  const place = usePlaces()[gameId];
  if (!place) return null;
  const lead = place.rank === 1;
  return (
    <span className={s.badge} data-lead={lead || undefined} data-small={small || undefined} data-testid={`place-${gameId}`} title={`You are number ${place.rank} of ${place.players} all time`}>
      {lead && (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M3 8.5l4.6 3.6L12 5l4.4 7.1L21 8.5 19.2 18H4.8zM5 19.5h14V21H5z" />
        </svg>
      )}
      <span aria-hidden>#{place.rank}</span>
      <span className="sr-only">Your place: {place.rank}</span>
    </span>
  );
}
