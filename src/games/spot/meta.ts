import type { GameMeta } from "@/platform/types";

export const spotMeta: GameMeta = {
  id: "spot",
  title: "Spot",
  tagline: "Two little pictures, a few sneaky differences. Find them all before the clock runs out.",
  category: "observation",
  durationSec: 120,
  howToPlay: [
    "Two pictures look the same, but a few things differ: a colour, something missing, something bigger or smaller.",
    "Tap a difference in either picture. Each find is worth 100, and finds in a row build a combo up to × 1.5.",
    "Clear a scene fast for a bonus of up to 200. A wrong tap costs 3 seconds and your combo.",
    "Five scenes, 32 seconds each. They get busier and hide more: three differences at first, five at the end.",
  ],
};
