import type { GameMeta } from "@/platform/types";

export const bordersMeta: GameMeta = {
  id: "borders",
  title: "Borders",
  tagline: "One country lights up on a blank map. Tap every country that touches it.",
  category: "geography",
  durationSec: 120,
  howToPlay: [
    "A country is lit up on a map with no names. Tap each country that shares a land border with it.",
    "Right taps get named on the map. Three wrong taps and the round ends, so don't guess wildly.",
    "60 per neighbour, plus 120 and a speed bonus for finding them all. Clear rounds in a row build a combo. Six countries, 25 seconds each.",
  ],
};
