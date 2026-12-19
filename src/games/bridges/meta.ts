import type { GameMeta } from "@/platform/types";

export const bridgesMeta: GameMeta = {
  id: "bridges",
  title: "Bridges",
  tagline: "Link every island with exactly as many bridges as its number. No crossings, nobody left stranded.",
  category: "logic",
  durationSec: 220,
  howToPlay: [
    "Each island's number is how many bridges it needs. Bridges run straight across rows or columns, one or two between any pair.",
    "Bridges can't cross each other, and in the end every island must be connected to every other. Drag from an island toward a neighbour to build; again for a double, again to remove.",
    "Three maps, each bigger. 200 per map and up to 300 for speed. Each map has exactly one solution.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "6, 8 and 10 islands" },
    { id: "normal", label: "Normal", blurb: "8, 11 and 14 islands, the daily" },
    { id: "hard", label: "Hard", blurb: "12, 16 and up to 19 islands" },
  ],
};
