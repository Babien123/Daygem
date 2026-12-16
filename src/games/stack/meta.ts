import type { GameMeta } from "@/platform/types";

export const stackMeta: GameMeta = {
  id: "stack",
  title: "Stack",
  tagline: "Drop the sliding block on the tower. Overhang gets sliced off.",
  category: "arcade",
  durationSec: 60,
  howToPlay: [
    "A block slides across above the tower. Tap (or press Space) to drop it.",
    "Whatever hangs over the edge is cut off, so the next block is narrower. Miss completely and it's over.",
    "10 per block. A perfect drop scores a bonus that grows with every perfect in a row, and three in a row grows the block back.",
  ],
};
