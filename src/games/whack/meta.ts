import type { GameMeta } from "@/platform/types";

export const whackMeta: GameMeta = {
  id: "whack",
  title: "Whack",
  tagline: "Gems pop up. Smash them. Bombs pop up too. Don't.",
  category: "reaction",
  durationSec: 45,
  howToPlay: [
    "Gems pop out of nine holes. Tap each one before it sinks. Gold gems are worth far more but vanish faster.",
    "Leave the bombs alone: hitting one costs a life, and three lives are all you get. Keys Q W E / A S D / Z X C work too.",
    "Each gem scores 40 plus up to 60 for speed, with a combo up to ×1.5. A missed gem or a bomb breaks it. 45 seconds, faster and faster.",
  ],
};
