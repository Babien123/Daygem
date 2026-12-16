import type { GameMeta } from "@/platform/types";

export const oddTileMeta: GameMeta = {
  id: "oddtile",
  title: "Odd Tile",
  tagline: "Every symbol is the same but one. Spot it before the clock runs out.",
  category: "observation",
  durationSec: 60,
  howToPlay: [
    "One tile differs from the rest: turned a little, a shade lighter, slightly smaller or mirrored. Tap it.",
    "Twelve grids, from 3 × 3 up to 7 × 7, and the difference gets subtler as they grow. Eight seconds each.",
    "Bigger grids score more, faster finds score more, and a streak builds a combo up to ×1.5.",
  ],
};
