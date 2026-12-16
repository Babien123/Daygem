import type { GameMeta } from "@/platform/types";

export const sleightMeta: GameMeta = {
  id: "sleight",
  title: "Sleight",
  tagline: "One tile hides the gem. Follow it through the shuffle.",
  category: "observation",
  durationSec: 75,
  howToPlay: [
    "The gem shows for a moment, then every tile flips face down.",
    "The tiles trade places. Keep your eye on the right one, then tap where the gem ended up.",
    "A right answer scores 100, plus a speed bonus counted from the moment the tiles stop. Right answers in a row build a combo, up to × 1.5.",
    "Six rounds. A few more moves each time, and near the end two pairs can swap at once.",
  ],
};
