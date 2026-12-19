import type { GameMeta } from "@/platform/types";

export const arrowsMeta: GameMeta = {
  id: "arrows",
  title: "Arrows",
  tagline: "Five arrows. Only the middle one matters. The others lie.",
  category: "reaction",
  durationSec: 45,
  howToPlay: [
    "A row of arrows flashes up. Answer the way the MIDDLE arrow points: tap ◀ or ▶, swipe, or press ← →.",
    "The neighbours soon start pointing the other way. Late on the rule changes: follow the one glowing arrow instead.",
    "36 rows. 30 points per right answer plus up to 70 for speed, with a combo up to ×1.5. A wrong way or a timeout breaks it.",
  ],
};
