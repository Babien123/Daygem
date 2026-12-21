import type { GameMeta } from "@/platform/types";
import { FLAG_THEMES } from "./theme-list";

export const flagsMeta: GameMeta = {
  id: "flags",
  title: "Flags",
  tagline: "A flag, four countries. The wrong answers look a lot like the right one.",
  category: "geography",
  durationSec: 80,
  howToPlay: [
    "You see a flag. Tap the country it belongs to.",
    "Watch out: later rounds mix in flags that look almost the same, like Chad and Romania.",
    "100 per right answer plus up to 150 for speed, with a combo for streaks. Ten flags, easy to hard, 8 seconds each.",
    "In free play, pick a theme first: the whole world, one continent, island nations or only lookalikes.",
  ],
  themes: FLAG_THEMES,
};
