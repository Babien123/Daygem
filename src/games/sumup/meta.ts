import type { GameMeta } from "@/platform/types";

export const sumUpMeta: GameMeta = {
  id: "sumup",
  title: "Sum Up",
  tagline: "Hit the target number. Tap tiles that add up to it, exactly.",
  category: "numbers",
  durationSec: 60,
  howToPlay: [
    "Tap numbers on the board that add up to exactly the target. Tap a chosen tile again to drop it.",
    "Used tiles fall away and new ones drop in, with a new target. 25 points per tile used.",
    "60 seconds. Go over the target and your selection resets.",
  ],
};
