import type { GameMeta } from "@/platform/types";

export const junctionMeta: GameMeta = {
  id: "junction",
  title: "Junction",
  tagline: "Gems roll down the rails. Throw the two switches so every one drops into the bin of its colour.",
  category: "reaction",
  durationSec: 45,
  howToPlay: [
    "Each gem takes whichever way its switch points when it rolls over it. Tap a switch (or press F and J) to flip it.",
    "Teal goes left, amber to the middle, rose to the right. Every gem in the right bin scores 100, with a combo up to ×1.5.",
    "Forty gems, and the rails keep speeding up. Set the switch for the next gem while the last one is still rolling.",
  ],
};
