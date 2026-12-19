import type { GameMeta } from "@/platform/types";

export const gridlockMeta: GameMeta = {
  id: "gridlock",
  title: "Gridlock",
  tagline: "A jammed lot, one gem. Slide the blocks out of the way and set it free in as few moves as you can.",
  category: "logic",
  durationSec: 200,
  howToPlay: [
    "Blocks only slide along their length: long-ways blocks left and right, tall blocks up and down.",
    "Get the green gem block out through the gap on the right. Each slide is one move, however far it goes.",
    "Four lots, each jammed tighter. 200 per lot, up to 150 for matching par (the fewest moves possible) and up to 300 for speed.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "3 to 9 moves" },
    { id: "normal", label: "Normal", blurb: "5 to 13 moves, the daily" },
    { id: "hard", label: "Hard", blurb: "9 to 18 moves" },
  ],
};
