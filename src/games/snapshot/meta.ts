import type { GameMeta } from "@/platform/types";

export const snapshotMeta: GameMeta = {
  id: "snapshot",
  title: "Snapshot",
  tagline: "A scene flashes up for a few seconds. Then three quick questions about it.",
  category: "memory",
  durationSec: 150,
  howToPlay: [
    "Study the scene while the shutter is open: which shapes, which colours, and where they sit.",
    "Then answer three questions: what colour was the star, how many circles, where was the red heart, what was in this spot?",
    "100 points per right answer plus a speed bonus, with a combo for streaks and a bonus for a perfect scene. Eight scenes, busier and quicker each time.",
  ],
};
