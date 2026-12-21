import type { GameMeta } from "@/platform/types";
import { SHAPE_THEMES } from "@/games/kit/shape-theme-list";

export const outlineMeta: GameMeta = {
  id: "outline",
  title: "Outline",
  tagline: "Just the shape of a country. Name it before the clock runs out.",
  category: "geography",
  durationSec: 80,
  howToPlay: [
    "A country's silhouette appears, with no map around it. Pick its name from four options.",
    "The wrong options are countries of a similar size, so look at the shape itself.",
    "100 for a right answer plus up to 200 for speed, with a combo for streaks. Eight countries, 10 seconds each.",
  ],
  themes: SHAPE_THEMES,
};
