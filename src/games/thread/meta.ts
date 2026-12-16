import type { GameMeta } from "@/platform/types";

export const threadMeta: GameMeta = {
  id: "thread",
  title: "Thread",
  tagline: "One line through every square, hitting the numbers in order.",
  category: "logic",
  durationSec: 120,
  howToPlay: [
    "Start on 1 and drag a single path to the highest number.",
    "The path must pass through every square once and reach the numbers in order. Drag back to undo.",
    "Three puzzles: 5×5, 6×6, 7×7. 200 for each solve plus up to 800 for speed.",
  ],
};
