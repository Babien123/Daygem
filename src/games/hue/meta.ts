import type { GameMeta } from "@/platform/types";

export const hueMeta: GameMeta = {
  id: "hue",
  title: "Hue",
  tagline: "See a colour for three seconds. Mix it back from memory.",
  category: "memory",
  durationSec: 60,
  howToPlay: [
    "A colour fills the screen for three seconds. Remember it.",
    "Then recreate it with the hue, saturation and brightness sliders and lock it in.",
    "Scored by how different the two look to the human eye. Five colours, up to 200 points each.",
  ],
};
