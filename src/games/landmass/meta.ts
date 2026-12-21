import type { GameMeta } from "@/platform/types";
import { SHAPE_THEMES } from "@/games/kit/shape-theme-list";

export const landmassMeta: GameMeta = {
  id: "landmass",
  title: "Landmass",
  tagline: "Two countries, drawn the same size. Which one is really bigger?",
  category: "geography",
  durationSec: 60,
  howToPlay: [
    "Two countries appear side by side, scaled to look the same size. Tap the one that is bigger in real life.",
    "Then watch them snap to true scale on top of each other.",
    "A right answer scores 100, plus a speed bonus that grows the faster you are. Right answers in a row build a combo, up to × 1.5.",
    "Seven rounds, from easy calls to near ties.",
  ],
  themes: SHAPE_THEMES,
};
