import type { GameMeta } from "@/platform/types";

export const leapfrogMeta: GameMeta = {
  id: "leapfrog",
  title: "Leapfrog",
  tagline: "Every move is a jump that takes a stone. Make the last jump and the computer is stuck.",
  category: "strategy",
  durationSec: 150,
  howToPlay: [
    "Tap one of your glowing stones, then a ringed square: it hops straight over a computer stone into the gap behind and takes it. You can keep hopping in the same direction.",
    "No diagonal hops and no plain steps: every move must take a stone. Whoever has no jump on their turn loses.",
    "Watch the jump counts: leave the computer few jumps and keep plenty for yourself. Win for 600 plus 15 per stone you keep and 10 per jump still open.",
  ],
};
