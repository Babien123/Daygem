import type { GameMeta } from "@/platform/types";

export const pairsMeta: GameMeta = {
  id: "pairs",
  title: "Pairs",
  tagline: "A quick peek, then every card turns over. Find the pairs before the clock runs out.",
  category: "memory",
  durationSec: 150,
  howToPlay: [
    "All cards show for a moment, then turn face down. Flip two at a time to find matching pairs.",
    "Three boards, each bigger than the last. On the final board the same shape comes in two colours.",
    "100 points per pair, with a combo for pairs in a row. A miss only breaks the combo if you had already seen one of the cards. Time left and few slips pay a board bonus.",
  ],
};
