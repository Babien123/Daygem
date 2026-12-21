import type { GameMeta } from "@/platform/types";
import { CAPITAL_THEMES } from "./themes";

export const capitalsMeta: GameMeta = {
  id: "capitals",
  title: "Capitals",
  tagline: "A country, four cities. Pick the capital, and don't fall for the famous one.",
  category: "knowledge",
  durationSec: 80,
  howToPlay: [
    "You see a country. Tap its capital among the four cities.",
    "Watch out: the biggest or most famous city often isn't the capital.",
    "100 per right answer plus up to 150 for speed, with a combo for streaks. Ten countries, easy to hard, 8 seconds each.",
  ],
  themes: CAPITAL_THEMES,
};
