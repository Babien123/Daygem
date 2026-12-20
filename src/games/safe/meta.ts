import type { GameMeta } from "@/platform/types";

export const safeMeta: GameMeta = {
  id: "safe",
  title: "Safe",
  tagline: "Watch the dial spin and stop, spin and stop. Then crack the safe yourself.",
  category: "memory",
  durationSec: 150,
  howToPlay: [
    "The dial turns right, then left, then right, pausing at each number of the combination. Only every tenth number is printed, so watch where it stops.",
    "Then turn the dial to the same stops in the same order: drag it round or use − and +, and press Set for each one.",
    "100 for a stop dead on, 75 one tick off, 45 two off, 20 three off. Near hits keep a combo going, and a safe with every stop within one tick opens for a bonus. Six safes, from two numbers to five.",
  ],
};
