import type { GameMeta } from "@/platform/types";

export const tintMeta: GameMeta = {
  id: "tint",
  title: "Tint",
  tagline: "One tile is a different shade. Find it, again and again, faster.",
  category: "observation",
  durationSec: 45,
  howToPlay: [
    "Every grid has one tile that's a slightly different shade. Tap it.",
    "Each find makes the grid bigger and the difference smaller. Level n is worth 10 × n points.",
    "45 seconds on the clock. A wrong tap costs 2 seconds.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "60 seconds, bolder shades, smaller grids" },
    { id: "normal", label: "Normal", blurb: "45 seconds, the daily game" },
    { id: "hard", label: "Hard", blurb: "40 seconds, faint shades, 3 s per miss" },
  ],
};
