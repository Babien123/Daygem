import type { GameMeta } from "@/platform/types";

export const rankItMeta: GameMeta = {
  id: "rankit",
  title: "Rank It",
  tagline: "Five countries. Put them in order, biggest first. Harder than it looks.",
  category: "knowledge",
  durationSec: 120,
  howToPlay: [
    "Drag five countries into order, biggest at the top: by population or by area.",
    "20 points for every pair you have the right way round (ten pairs), +100 if the whole order is right.",
    "Five rounds, 30 seconds each. The gaps get closer as you go.",
  ],
};
