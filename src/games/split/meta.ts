import type { GameMeta } from "@/platform/types";

export const splitMeta: GameMeta = {
  id: "split",
  title: "Split",
  tagline: "Two lanes, two thumbs. Hit the side that lights up, until the rules flip.",
  category: "reaction",
  durationSec: 45,
  howToPlay: [
    "A light lands in the left or right lane. Hit that lane, fast. Keys F and J (or ← and →) work too.",
    "When MIRROR shows, hit the opposite lane instead. When both lanes light up, hit both.",
    "40 signals, each a bit quicker. 20 points per hit plus up to 40 for speed, with a combo for streaks. A wrong lane, a miss or a jump start breaks it.",
  ],
};
