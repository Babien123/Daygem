import type { GameMeta } from "@/platform/types";

export const lookoutMeta: GameMeta = {
  id: "lookout",
  title: "Lookout",
  tagline: "One icon in the crowd matches the card. Find it, then the next, for 45 seconds.",
  category: "observation",
  durationSec: 45,
  howToPlay: [
    "The magnifying glass shows a shape, a colour and a marking. Exactly one icon in the crowd matches all three. Tap it.",
    "Each find is worth 100 plus a speed bonus, and finds in a row build a combo up to × 1.5.",
    "The crowd grows with every find, and more icons differ from the card by just one thing. Later they tilt, but tilt never matters.",
    "45 seconds on the clock. A wrong tap costs 2 seconds and your combo.",
  ],
};
