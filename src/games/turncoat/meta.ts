import type { GameMeta } from "@/platform/types";

export const turncoatMeta: GameMeta = {
  id: "turncoat",
  title: "Turncoat",
  tagline: "Trap a line of the computer's discs between two of yours and they switch sides.",
  category: "strategy",
  durationSec: 180,
  howToPlay: [
    "Place a disc so that one or more lines of the computer's discs sit between it and another of yours. Every trapped disc flips to your colour.",
    "If you can't move, you pass. The game ends when neither side can move. Today's board has two rocks that block lines, the same for everyone.",
    "Win for 600 plus 40 per disc of margin. A draw is 400. A loss still pays 15 per disc you hold.",
  ],
};
