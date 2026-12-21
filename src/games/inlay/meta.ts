import type { GameMeta } from "@/platform/types";

export const inlayMeta: GameMeta = {
  id: "inlay",
  title: "Inlay",
  tagline: "A silhouette and a handful of pieces. Turn them, drop them, fill it exactly.",
  category: "spatial",
  durationSec: 240,
  howToPlay: [
    "Drag every piece from the tray into the dark silhouette until it is filled exactly. Tap a piece to turn it a quarter turn.",
    "Pieces turn but never flip. Tap a placed piece to lift it back out. On a keyboard: number keys pick a piece, R turns it, then click a square.",
    "Five puzzles. 120 for each one filled plus up to 80 for speed, with a combo for solving in a row. Run out of time and you keep a little for what you filled.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "Three or four pieces" },
    { id: "normal", label: "Normal", blurb: "Four to six pieces, the daily mix" },
    { id: "hard", label: "Hard", blurb: "Up to seven pieces, bigger silhouettes" },
  ],
};
