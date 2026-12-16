import type { GameMeta } from "@/platform/types";

export const driftMeta: GameMeta = {
  id: "drift",
  title: "Drift",
  tagline: "Steer a light through gates that fall faster and narrower. One touch and it's over.",
  category: "arcade",
  durationSec: 60,
  howToPlay: [
    "Move your finger or mouse left and right to steer the light (arrow keys work too).",
    "Slip through the gap in each falling gate. The gates speed up and the gaps shrink.",
    "10 points a gate, 20 if you pass through the middle. Touch a gate and the run ends.",
  ],
};
