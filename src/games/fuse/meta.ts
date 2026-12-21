import type { GameMeta } from "@/platform/types";

export const fuseMeta: GameMeta = {
  id: "fuse",
  title: "Fuse",
  tagline: "Four bombs, four fuses, all burning at their own speed. Cut each one at the last safe moment.",
  category: "reaction",
  durationSec: 50,
  howToPlay: [
    "Every bomb has a fuse burning round it. Tap the bomb (or press Q W A S) once the spark is in the green, before it reaches the end.",
    "The later you cut, the more it pays: 30 at the start of the green, up to 100 at the very end, with a combo up to ×1.5. Gold bombs pay triple but burn fast.",
    "Cut too early and it's a dud, no points. Let one blow and you lose a life. Three lives, 50 seconds, more and faster bombs.",
  ],
};
