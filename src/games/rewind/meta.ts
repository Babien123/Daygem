import type { GameMeta } from "@/platform/types";

export const rewindMeta: GameMeta = {
  id: "rewind",
  title: "Rewind",
  tagline: "Watch the token hop across the board, then rewind it home the exact way it came.",
  category: "memory",
  durationSec: 120,
  howToPlay: [
    "A token hops up, down, left and right. When it stops, walk it back home by playing its hops backwards: last hop first, each one reversed.",
    "Use the arrow pad, swipe on the board, or the arrow keys. Each level adds a hop, and from level 5 the arrow tape no longer shows: just the token.",
    "A wrong hop costs a life (you have three) and brings a fresh route of the same length. Longer routes, quick rewinds and clean streaks score more.",
  ],
};
