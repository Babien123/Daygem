import type { GameMeta } from "@/platform/types";

export const tempoMeta: GameMeta = {
  id: "tempo",
  title: "Tempo",
  tagline: "Four clicks, then silence. Keep the beat going on your own.",
  category: "sound",
  durationSec: 60,
  howToPlay: [
    "Turn the sound on. Tap the circle and four clicks count you in.",
    "Then the clicks stop. Keep tapping the same beat eight more times.",
    "Each beat scores up to 100: perfect within 15 ms, nothing past 160 ms. Five tempos, slow to fast.",
  ],
};
