import type { GameMeta } from "@/platform/types";

export const snapMeta: GameMeta = {
  id: "snap",
  title: "Snap",
  tagline: "Twenty targets pop up one at a time. Hit each before it fades.",
  category: "reaction",
  durationSec: 45,
  howToPlay: [
    "Tap or click each target as soon as it appears. It fades in 1.5 seconds.",
    "50 points per hit plus up to 100 for speed. Hits in a row build a combo; a stray tap on empty space breaks it.",
    "The targets shrink as you go, and the last eight drift across the field.",
  ],
};
