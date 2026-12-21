"use client";

import { useState } from "react";
import { favoritesStore, useFavorites } from "@/platform/favorites";
import { useHydrated } from "@/platform/hooks";
import s from "./FavoriteButton.module.css";

/**
 * The heart that adds a game to Favorites. `card` sits over a game card's top-right corner (it must
 * be a sibling of the card's link, never inside it); `intro` is a labelled pill on the game's intro.
 * Renders nothing before hydration, since favourites live on this device.
 */
export function FavoriteButton({ gameId, title, placement = "card" }: { gameId: string; title: string; placement?: "card" | "intro" }) {
  const hydrated = useHydrated();
  const on = useFavorites().includes(gameId);
  const [pop, setPop] = useState(0);
  if (!hydrated) return null;
  return (
    <button
      type="button"
      className={s.fav}
      data-placement={placement}
      data-on={on || undefined}
      aria-pressed={on}
      aria-label={placement === "card" ? (on ? `Remove ${title} from favorites` : `Add ${title} to favorites`) : undefined}
      title={on ? "Remove from favorites" : "Add to favorites"}
      data-testid={`fav-${gameId}`}
      onClick={() => {
        if (favoritesStore.toggle(gameId)) setPop((n) => n + 1);
      }}
    >
      <svg key={pop} className={pop ? s.pop : undefined} width="18" height="18" viewBox="0 0 24 24" aria-hidden>
        <path
          d="M12 20.3s-7.6-4.6-9.3-9.4C1.6 7.7 3.6 4.5 6.9 4.2c2-.2 3.7.9 5.1 2.7 1.4-1.8 3.1-2.9 5.1-2.7 3.3.3 5.3 3.5 4.2 6.7-1.7 4.8-9.3 9.4-9.3 9.4Z"
          fill={on ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      </svg>
      {placement === "intro" && <span>{on ? "In favorites" : "Favorite"}</span>}
    </button>
  );
}
