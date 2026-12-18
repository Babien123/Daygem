import type { GameMeta } from "@/platform/types";

export const pixelsMeta: GameMeta = {
  id: "pixels",
  title: "Pixels",
  tagline: "Paint the hidden picture from number clues alone. Every pixel can be worked out.",
  category: "logic",
  durationSec: 210,
  howToPlay: [
    "The numbers beside each row and above each column are its runs of filled pixels, in order. “3 1” means three in a row, a gap, then one.",
    "Tap or drag to fill. Switch to ✕ (or right-click) to mark pixels you know are empty. A wrong fill is a mistake.",
    "Three boards, the last one a hidden picture. 200 per board, up to 300 for speed, −40 per mistake.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "5×5, 5×5 and 6×6" },
    { id: "normal", label: "Normal", blurb: "5×5, 7×7, then an 8×8 picture" },
    { id: "hard", label: "Hard", blurb: "7×7, 8×8, then a 10×10 picture" },
  ],
};
