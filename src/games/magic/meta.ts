import type { GameMeta } from "@/platform/types";

export const magicMeta: GameMeta = {
  id: "magic",
  title: "Magic",
  tagline: "A 3 × 3 square with holes. Drop the loose numbers in so every row and column hits its sum.",
  category: "numbers",
  durationSec: 240,
  howToPlay: [
    "Each row and column shows the sum it needs. Tap a loose tile, then an empty cell. There is exactly one way to fit them.",
    "Tap two placed tiles to swap them, or one tile twice to take it back. Sums turn green when right and red when they can't be.",
    "Five squares, 90 seconds each, more holes as you go and diagonals on the last one. 200 or more per square plus a time bonus, a little less for extra moves, and a combo.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "Fewer holes, no diagonals" },
    { id: "normal", label: "Normal", blurb: "Three to six holes, the daily game" },
    { id: "hard", label: "Hard", blurb: "Up to seven holes, numbers to 20, diagonals" },
  ],
};
