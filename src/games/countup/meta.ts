import type { GameMeta } from "@/platform/types";

export const countUpMeta: GameMeta = {
  id: "countup",
  title: "Count Up",
  tagline: "1, 2, 3… find every number in order. The grid won't make it easy.",
  category: "reaction",
  durationSec: 70,
  howToPlay: [
    "Numbers are scattered over a grid. Tap 1, then 2, then 3, all the way up, as fast as you can.",
    "Each tap scores 20 plus up to 60 for speed, with a combo for streaks. A wrong tap breaks it. A board with no wrong taps earns a 150 bonus.",
    "Four boards: 1 to 9, 1 to 16, 1 to 25 in clashing colours, and a final 1 to 16 that reshuffles after every tap.",
  ],
};
