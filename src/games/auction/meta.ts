import type { GameMeta } from "@/platform/types";

export const auctionMeta: GameMeta = {
  id: "auction",
  title: "Auction",
  tagline: "Eight antiques, three rival collectors, 40 coins each. Bid in secret and read the room.",
  category: "strategy",
  durationSec: 150,
  howToPlay: [
    "Each lot, everyone bids in secret. The highest bid wins the lot and pays. You can see every rival's coins and what they collect.",
    "Each lot is worth points. Three of one kind (maps, clocks or vases) makes a set worth 12 more. Coins left at the end are worth nothing.",
    "10 per point you collect, plus 300 for finishing first. The lots and the rivals are the same for everyone today.",
  ],
};
