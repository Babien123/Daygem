import type { GameMeta } from "@/platform/types";

export const tubeMeta: GameMeta = {
  id: "tube",
  title: "Tube",
  tagline: "Gems drop into a sealed tube, and some come back out. What's third from the top?",
  category: "memory",
  durationSec: 150,
  howToPlay: [
    "Gems drop into a covered tube one at a time. You only see each one as it goes in. Later, the top gem is sometimes lifted back out.",
    "Then two questions about what's inside: which colour is on top, 3rd from the bottom, just below the green, how many blue.",
    "100 points per right answer with a combo for streaks, plus a bonus when you get both questions about a tube right. Eight tubes, each longer than the last.",
  ],
};
