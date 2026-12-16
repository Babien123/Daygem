import type { GameMeta } from "@/platform/types";

export const turnMeta: GameMeta = {
  id: "turn",
  title: "Turn",
  tagline: "Same shape, turned? Or its mirror image? Decide fast.",
  category: "spatial",
  durationSec: 45,
  howToPlay: [
    "Two block shapes. The right one is always turned. Is it the same piece, or the mirror image?",
    "40 points per right call plus up to 60 for speed, with a combo for streaks.",
    "45 seconds. Shapes get bigger and the turns get less tidy as you go.",
  ],
};
