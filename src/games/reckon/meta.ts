import type { GameMeta } from "@/platform/types";

export const reckonMeta: GameMeta = {
  id: "reckon",
  title: "Reckon",
  tagline: "Four numbers, one target. Add, subtract, multiply and divide your way there.",
  category: "numbers",
  durationSec: 150,
  howToPlay: [
    "Tap a number, an operation, then another number. The two become their result.",
    "Keep combining until one of your numbers is the target. Results must stay whole and above zero.",
    "200 points per solve plus up to 300 for speed. Five puzzles, 45 seconds each. Undo is free.",
  ],
};
