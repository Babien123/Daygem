import type { GameMeta } from "@/platform/types";

export const pairUpMeta: GameMeta = {
  id: "pairup",
  title: "Pair Up",
  tagline: "A wall of near-identical tiles. Only two are twins. Find them.",
  category: "observation",
  durationSec: 90,
  howToPlay: [
    "Every tile is a little quilt of coloured squares. Exactly two are identical. Tap one, then its twin.",
    "100 for the pair plus up to 150 for speed, and clean pairs in a row build a combo up to × 1.5.",
    "A wrong pair costs 40 points and the combo. Later walls hide a turned copy of the twin: turned doesn't count.",
    "Ten walls, growing from 6 tiles to 20, with 15 to 25 seconds each.",
  ],
};
