import type { GameMeta } from "@/platform/types";

export const tumbleMeta: GameMeta = {
  id: "tumble",
  title: "Tumble",
  tagline: "Letters keep falling into the well. Trace words to clear them before it fills.",
  category: "words",
  durationSec: 125,
  howToPlay: [
    "Letters drop into six columns, faster and faster. Drag across touching letters (sideways, up, down or diagonal) to spell a word of three to five letters.",
    "Real words vanish and everything above falls. 20 for three letters, 50 for four, 100 for five, with a combo for quick finds.",
    "If the well fills to the brim, it overflows and the run ends. Hold out for two minutes for a survival bonus, plus 10 for every empty cell.",
  ],
};
