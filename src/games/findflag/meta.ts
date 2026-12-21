import type { GameMeta } from "@/platform/types";
import { FLAG_THEMES } from "@/games/flags/theme-list";

export const findFlagMeta: GameMeta = {
  id: "findflag",
  title: "Find the Flag",
  tagline: "A country, four flags. Tap the right one before the lookalikes fool you.",
  category: "geography",
  durationSec: 90,
  howToPlay: [
    "You see a country's name. Tap its flag among the four (keys 1–4 work too).",
    "Later rounds put flags that look almost the same side by side, like Indonesia and Monaco.",
    "100 per right answer plus up to 150 for speed, with a combo for streaks. Ten countries, easy to hard, 9 seconds each.",
    "In free play, pick a theme first: the whole world, one continent, island nations or only lookalikes.",
  ],
  themes: FLAG_THEMES,
};
