import type { GameMeta } from "@/platform/types";

export const sixesMeta: GameMeta = {
  id: "sixes",
  title: "Sixes",
  tagline: "Sudoku, shrunk to a coffee break. Fill a 6×6 grid so every row, column and box has 1 to 6.",
  category: "logic",
  durationSec: 210,
  howToPlay: [
    "Every row, every column and every 2×3 box holds the digits 1 to 6 exactly once.",
    "Tap a cell, then a digit. A wrong digit bounces off and counts as a mistake. Notes let you pencil in options.",
    "Three grids, each with fewer clues. 200 per grid, up to 300 for speed, −40 per mistake. No guessing needed, ever.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "Lots of clues to start from" },
    { id: "normal", label: "Normal", blurb: "16, 14, then 12 clues, the daily" },
    { id: "hard", label: "Hard", blurb: "Down to 10 or 11 clues" },
  ],
};
