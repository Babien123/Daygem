import type { GameMeta } from "@/platform/types";
import { SHAPE_THEMES } from "@/games/kit/shape-theme-list";

export const dueNorthMeta: GameMeta = {
  id: "duenorth",
  title: "Due North",
  tagline: "Four cities, four corners of the world. Line them up from north to south.",
  category: "geography",
  durationSec: 90,
  howToPlay: [
    "Tap the four cities in order, starting with the one furthest north. Tap a numbered city again to undo.",
    "They're spread around the globe, so you can't read them off one coastline. Europe sits further north than most people think.",
    "50 for every pair in the right order, plus 100 and a speed bonus for a perfect line. Perfect rounds in a row build a combo. Six rounds, closer each time.",
  ],
  themes: SHAPE_THEMES,
};
