import type { GameMeta } from "@/platform/types";

export const dialsMeta: GameMeta = {
  id: "dials",
  title: "Dials",
  tagline: "A lock of letter dials. Turn them until all three rows spell words at once.",
  category: "words",
  durationSec: 180,
  howToPlay: [
    "Each dial is a ring of letters, and three rows show through the window. Some letters on every ring are decoys.",
    "Drag a dial up or down, or tap its arrows. A row lights up when it spells a word. When all three rows are words, the lock opens. Any three real words count.",
    "100 per lock plus up to 100 for speed, with a combo for streaks. Six locks, a minute each, and they grow from four dials to five.",
  ],
};
