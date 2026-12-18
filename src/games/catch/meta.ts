import type { GameMeta } from "@/platform/types";

export const catchMeta: GameMeta = {
  id: "catch",
  title: "Catch",
  tagline: "Three lanes. Gems rain down. Catch them, dodge the rocks.",
  category: "reaction",
  durationSec: 42,
  howToPlay: [
    "Tap a lane to jump your catcher there (or press 1 2 3, or ← →). Catch every gem that falls.",
    "Dodge the rocks: catching one costs a life, and you have three. Gold gems are worth far more.",
    "Each gem scores 60 and a gold gem 200, times a combo up to ×1.5. A dropped gem or a rock breaks it. 40 seconds, faster and faster.",
  ],
};
