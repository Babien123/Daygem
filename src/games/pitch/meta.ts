import type { GameMeta } from "@/platform/types";

export const pitchMeta: GameMeta = {
  id: "pitch",
  title: "Pitch",
  tagline: "Two notes. Is the second higher or lower? They keep getting closer.",
  category: "sound",
  durationSec: 60,
  howToPlay: [
    "Turn the sound on. You hear two notes, one after the other.",
    "Answer whether the second is higher or lower. Each right answer brings them closer together.",
    "Finer differences pay more. Three misses and the game ends. Your result is the smallest gap you heard, in cents.",
  ],
};
