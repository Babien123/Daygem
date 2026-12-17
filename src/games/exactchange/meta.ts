import type { GameMeta } from "@/platform/types";

export const exactChangeMeta: GameMeta = {
  id: "exactchange",
  title: "Exact Change",
  tagline: "Pay the exact amount in as few coins as you can. Today's coins aren't the usual ones.",
  category: "numbers",
  durationSec: 120,
  howToPlay: [
    "Every day has its own set of coins, like 1, 4, 9 and 15. Tap coins to pay the amount exactly, then press Pay.",
    "Use as few coins as possible. Grabbing the biggest coin first is often a trap.",
    "Eight amounts, 30 seconds each. 100 points for the fewest possible coins, less for each extra coin, plus a speed bonus and a combo for perfect rounds.",
  ],
};
