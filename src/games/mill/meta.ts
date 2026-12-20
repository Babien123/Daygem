import type { GameMeta } from "@/platform/types";

export const millMeta: GameMeta = {
  id: "mill",
  title: "Mill",
  tagline: "Place six pieces, then slide them. Three in a row on a side takes one of the computer's.",
  category: "strategy",
  durationSec: 180,
  howToPlay: [
    "First take turns placing your six pieces on the points. Then slide one piece per turn along a line to a neighbouring empty point.",
    "Three of yours along one side of a square is a mill: take any computer piece that isn't in a mill itself. Opening and closing a mill again counts every time.",
    "Bring the computer down to two pieces, or leave it no move, to win: 600 plus 40 per piece you keep. Twenty moves without a capture is a draw (400).",
  ],
};
