import type { GameMeta } from "@/platform/types";

export const afterimageMeta: GameMeta = {
  id: "afterimage",
  title: "Afterimage",
  tagline: "A pattern flashes on the grid. Rebuild it from memory.",
  category: "memory",
  durationSec: 90,
  howToPlay: [
    "Some tiles light up for about a second. Then tap the same tiles back, in any order.",
    "Each level adds a tile, and the grid grows as you go.",
    "Three wrong taps in one level costs a life. You have three. Clean levels score extra.",
  ],
};
