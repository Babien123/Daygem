import type { GameMeta } from "@/platform/types";

export const seekMeta: GameMeta = {
  id: "seek",
  title: "Seek",
  tagline: "Six words on a theme, hidden in a grid of letters. Two minutes to find them.",
  category: "words",
  durationSec: 120,
  howToPlay: [
    "Six words on today's theme are hidden in the grid. Drag across a word from its first letter to its last.",
    "Words run across, down or diagonally. Two of them are written backwards.",
    "15 points per letter. Find all six and every second left adds 2 more.",
  ],
};
