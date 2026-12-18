import type { GameMeta } from "@/platform/types";

export const wheelMeta: GameMeta = {
  id: "wheel",
  title: "Wheel",
  tagline: "Eight letters on a wheel. Spin out as many words as you can in two minutes.",
  category: "words",
  durationSec: 120,
  howToPlay: [
    "Tap letters (or type) to make words of four letters or more. Every word must use the gem in the middle. Letters can be used again.",
    "Longer words score more: 50 for four letters up to 230 for eight. Use all eight letters for 300 extra.",
    "Find words quickly one after another to build a combo. Stuck? Shuffle the wheel.",
  ],
};
