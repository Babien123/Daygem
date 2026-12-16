import type { GameMeta } from "@/platform/types";

export const trailMeta: GameMeta = {
  id: "trail",
  title: "Trail",
  tagline: "Numbers scattered on a grid. Tap 1 and the rest vanish. Keep going.",
  category: "memory",
  durationSec: 120,
  howToPlay: [
    "Numbers appear on the grid. Take a look, then tap 1. All the other numbers turn into blank tiles.",
    "Tap the tiles in order from memory. Each level adds one more number.",
    "You have two lives. Longer trails are worth far more.",
  ],
};
