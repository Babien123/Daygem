import type { GameMeta } from "@/platform/types";

export const kaleidoMeta: GameMeta = {
  id: "kaleido",
  title: "Kaleido",
  tagline: "A perfectly symmetric pattern. Almost. Find the one tile that breaks it.",
  category: "observation",
  durationSec: 100,
  howToPlay: [
    "Every board is symmetric: mirrored left to right and top to bottom, later turned four ways like a pinwheel.",
    "So every tile has three partners that match it. One tile doesn't: wrong colour, wrong shape, or turned the wrong way.",
    "Tap it. 100 for the right tile, plus a speed bonus and a combo for streaks.",
    "Eight boards, each a little sneakier.",
  ],
};
