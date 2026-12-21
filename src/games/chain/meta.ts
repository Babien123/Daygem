import type { GameMeta } from "@/platform/types";

export const chainMeta: GameMeta = {
  id: "chain",
  title: "Chain",
  tagline: "STONE, NEAR, ARCH, CHIP. Each word starts with the last two letters of the one before.",
  category: "words",
  durationSec: 95,
  howToPlay: [
    "Every word must start with the last two letters of the word before. Four or five letters, no repeats.",
    "40 for a four-letter word, 70 for five, plus a bonus when you link off an awkward pair. Keep linking quickly for a combo.",
    "Ending on a pair that leads nowhere gives you a fresh start. Stuck? You have three new pairs to spend. Ninety seconds.",
  ],
};
