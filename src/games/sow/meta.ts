import type { GameMeta } from "@/platform/types";

export const sowMeta: GameMeta = {
  id: "sow",
  title: "Sow",
  tagline: "Scoop a pit, sow the seeds one by one, and end in your store to go again.",
  category: "strategy",
  durationSec: 150,
  howToPlay: [
    "Tap one of your pits (bottom row). Its seeds are sown one per pit, counter-clockwise, into your store on the right but never the computer's.",
    "Last seed in your store: go again. Last seed in an empty pit of yours: capture it plus everything in the pit opposite.",
    "When one side runs out, each player keeps what is left on their side. Most seeds in the store wins: 600 plus 15 per seed of margin.",
  ],
};
