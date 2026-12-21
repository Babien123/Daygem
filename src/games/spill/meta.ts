import type { GameMeta } from "@/platform/types";

export const spillMeta: GameMeta = {
  id: "spill",
  title: "Spill",
  tagline: "Pick a colour and your patch floods into every touching square of it. Spill over half the board first.",
  category: "strategy",
  durationSec: 150,
  howToPlay: [
    "You hold the top-left corner, the computer the bottom-right. Pick a colour: your whole patch turns that colour and soaks up every touching square of it.",
    "You can't pick your own colour or the computer's current one, so taking the colour it needs is a block. Rocks never fill and make chokepoints.",
    "Claim more than half the open squares to win: 600 plus 8 per square of margin. A loss still pays 5 per square you held.",
  ],
};
