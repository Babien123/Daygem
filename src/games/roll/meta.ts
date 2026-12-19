import type { GameMeta } from "@/platform/types";

export const rollMeta: GameMeta = {
  id: "roll",
  title: "Roll",
  tagline: "Tip the die onto the gem with the right number on top.",
  category: "spatial",
  durationSec: 180,
  howToPlay: [
    "Roll the die one square at a time with the arrows, a swipe or a tap on the next square. Every roll tips it over an edge, so the number on top changes.",
    "Stop on the gem with the number it asks for facing up. Stone blocks are in the way. Opposite faces always add to 7.",
    "Six boards. 100 a board, up to 100 for matching par (25 less per extra roll) and 100 for speed, with a combo for streaks.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "5×5 boards, short trips" },
    { id: "normal", label: "Normal", blurb: "5×5 to 6×6, the daily mix" },
    { id: "hard", label: "Hard", blurb: "Up to 7×7, long twisty trips" },
  ],
};
