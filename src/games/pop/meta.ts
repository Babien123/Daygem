import type { GameMeta } from "@/platform/types";

export const popMeta: GameMeta = {
  id: "pop",
  title: "Pop",
  tagline: "24 targets, each shrinking away. Hit them before they're gone.",
  category: "reaction",
  durationSec: 35,
  howToPlay: [
    "A target appears and starts shrinking at once. Click or tap it before it disappears.",
    "Each hit scores 50 plus up to 150 for speed. Hits in a row build a combo up to x1.5.",
    "Later targets are smaller and quicker. Clicking empty space breaks your combo.",
  ],
};
