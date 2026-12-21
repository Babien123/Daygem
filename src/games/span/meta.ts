import type { GameMeta } from "@/platform/types";

export const spanMeta: GameMeta = {
  id: "span",
  title: "Span",
  tagline: "Link top to bottom across the hexes while the computer builds left to right. Someone always gets through.",
  category: "strategy",
  durationSec: 150,
  howToPlay: [
    "Take turns claiming a hexagon. You want an unbroken chain from the top edge to the bottom edge; the computer wants left to right.",
    "Stones never move and the board can't jam: one of you always gets through. Block the computer's road while you build your own.",
    "Gold hexes count for both of you. Win for 600 plus 15 for every stone under 24 you needed.",
  ],
};
