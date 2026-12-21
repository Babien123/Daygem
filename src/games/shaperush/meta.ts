import type { GameMeta } from "@/platform/types";
import { SHAPE_THEMES } from "@/games/kit/shape-theme-list";

export const shapeRushMeta: GameMeta = {
  id: "shaperush",
  title: "Shape Rush",
  tagline: "45 seconds of country silhouettes. Two names each. Go.",
  category: "geography",
  durationSec: 50,
  howToPlay: [
    "A country's outline appears with two names under it. Tap the right one, as many as you can in 45 seconds.",
    "The first few are big and famous. After that, the wrong name is a country from the same continent.",
    "100 per right answer plus a speed bonus, with a combo for streaks. A wrong answer breaks the combo and freezes you for a second. Arrow keys work too.",
  ],
  themes: SHAPE_THEMES,
};
