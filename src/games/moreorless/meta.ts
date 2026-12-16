import type { GameMeta } from "@/platform/types";

export const moreOrLessMeta: GameMeta = {
  id: "moreorless",
  title: "More or Less",
  tagline: "More or fewer people? Keep the chain going as long as you can.",
  category: "knowledge",
  durationSec: 90,
  howToPlay: [
    "You see one country's population. Does the next country have more or fewer people?",
    "Right answers chain on: the new country becomes the one to beat. The gaps get closer as you go.",
    "100 per correct answer with a combo up to x1.5. One wrong answer, or 10 seconds without one, ends the run.",
  ],
};
