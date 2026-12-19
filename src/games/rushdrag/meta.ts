import type { GameMeta } from "@/platform/types";

export const rushDragMeta: GameMeta = {
  id: "rushdrag",
  title: "Rush or Drag",
  tagline: "A drum groove quietly speeds up, slows down or holds steady. Can your ear tell?",
  category: "sound",
  durationSec: 120,
  howToPlay: [
    "The first bar sets the tempo. Then the groove may creep faster (rushing), slower (dragging) or stay steady. Call it any time after the first bar. Play with sound on.",
    "Every right answer makes the next change smaller and worth more: 100 points at 14%, 200 at 3.5%, about 300 at 1.5%. A wrong answer makes it bigger again.",
    "Combo for streaks. Fifteen grooves; three wrong answers end the game.",
  ],
};
