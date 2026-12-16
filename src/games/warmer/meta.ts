import type { GameMeta } from "@/platform/types";

export const warmerMeta: GameMeta = {
  id: "warmer",
  title: "Warmer",
  tagline: "One hidden country. Every guess tells you how close you are.",
  category: "geography",
  durationSec: 120,
  howToPlay: [
    "Type any country to start. It lights up on the map, from icy blue (far away) to red hot (close).",
    "Each guess shows the distance in km from its border to the hidden country, and an arrow pointing the way.",
    "Find it in as few guesses as you can: first guess 1,000 points, and each extra guess costs 10%.",
  ],
};
