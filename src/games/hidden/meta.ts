import type { GameMeta } from "@/platform/types";

export const hiddenMeta: GameMeta = {
  id: "hidden",
  title: "Hidden",
  tagline: "A line of ordinary words hides an animal, a fruit, a city… across the gaps. Spot it.",
  category: "words",
  durationSec: 150,
  howToPlay: [
    "Each line of words hides one word from a theme, running straight across the spaces: SCAR ROTS hides CARROT.",
    "Tap the first and last letter of the hidden word, or drag across it. Three wrong guesses and the round is gone.",
    "100 per find plus up to 100 for speed, minus 30 for each wrong guess, with a combo for streaks. Eight lines, and they get longer.",
  ],
};
