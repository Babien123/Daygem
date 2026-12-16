import type { GameMeta } from "@/platform/types";

export const siegeMeta: GameMeta = {
  id: "siege",
  title: "Siege",
  tagline: "Eight waves march down the valley road. One move before each: build a tower or make one stronger.",
  category: "strategy",
  durationSec: 180,
  howToPlay: [
    "Before each wave, tap a square beside the road and build an Archer, a Cannon or a Frost tower, or tap a tower you own to upgrade it. Then send the wave.",
    "Archers reach far, Cannons hit groups, Frost slows everything near it. Squares where the road bends past twice are worth the most. Waves get tougher fast.",
    "10 points per foe stopped and 60 per life left. Let nothing through for a 300 bonus. Today's road and waves are the same for everyone.",
  ],
};
