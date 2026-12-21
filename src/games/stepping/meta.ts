import type { GameMeta } from "@/platform/types";

export const steppingMeta: GameMeta = {
  id: "stepping",
  title: "Stepping Stones",
  tagline: "6 → 18 → 9 → 45 → 5. Cross the grid, but every step must divide, or be divided by, the last.",
  category: "numbers",
  durationSec: 200,
  howToPlay: [
    "Start in the top-left corner and reach the bottom-right. Step up, down, left or right, but only onto a number that divides yours or that yours divides: 12 → 4 is fine, 12 → 8 is not.",
    "Tap a cell on your path to go back to it, free. A step that breaks the rule costs 15 points.",
    "Five grids, bigger each time. Points for every grid, a speed bonus, +100 for the shortest path, and a combo.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "Small grids and numbers" },
    { id: "normal", label: "Normal", blurb: "Up to 6 × 6 and 99, the daily game" },
    { id: "hard", label: "Hard", blurb: "Big grids, numbers up to 180" },
  ],
};
