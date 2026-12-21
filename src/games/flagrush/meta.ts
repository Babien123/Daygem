import type { GameMeta } from "@/platform/types";
import { FLAG_THEMES } from "@/games/flags/theme-list";

export const flagRushMeta: GameMeta = {
  id: "flagrush",
  title: "Flag Rush",
  tagline: "45 seconds of flags. Two names each. How many can you name?",
  category: "geography",
  durationSec: 50,
  howToPlay: [
    "A flag appears with two country names. Tap the right one (or use ← →).",
    "Right answers come fast and build a combo; a wrong one freezes you for a second.",
    "It starts with famous flags. After a few, the decoy is a lookalike.",
    "In free play, pick a theme first: the whole world, one continent, island nations or only lookalikes.",
  ],
  themes: FLAG_THEMES,
};
