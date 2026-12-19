import type { GameMeta } from "@/platform/types";

export const fourUpMeta: GameMeta = {
  id: "fourup",
  title: "Four Up",
  tagline: "Drop discs, line up four before the computer does.",
  category: "strategy",
  durationSec: 150,
  howToPlay: [
    "Tap a column to drop a disc. It falls to the lowest free space. You go first.",
    "Four of yours in a row, across, up or diagonally, wins. Block the computer's lines before it gets four.",
    "Today's frame has two stones, the same for everyone. A win is 600 plus 12 for every space still empty. A draw is 400.",
  ],
};
