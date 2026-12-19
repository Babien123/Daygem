import type { GameMeta } from "@/platform/types";

export const factOrFictionMeta: GameMeta = {
  id: "factorfiction",
  title: "Fact or Fiction",
  tagline: "Bats are blind. Venus has no moons. Sixty seconds to sort the facts from the myths.",
  category: "knowledge",
  durationSec: 65,
  howToPlay: [
    "A statement appears. Swipe right or tap Fact if it's true, swipe left or tap Fiction if it isn't.",
    "Answer as many as you can in 60 seconds. A wrong answer shows you why, and that costs you time.",
    "100 per right answer plus up to 50 for speed, with a combo up to x1.5 for streaks. It starts easy and gets sneakier.",
  ],
};
