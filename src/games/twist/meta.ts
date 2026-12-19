import type { GameMeta } from "@/platform/types";

export const twistMeta: GameMeta = {
  id: "twist",
  title: "Twist",
  tagline: "Place a marble, then turn a corner of the board. Five in a row wins.",
  category: "strategy",
  durationSec: 150,
  howToPlay: [
    "Every turn has two parts: tap an empty hole to place a marble, then tap an arrow to turn one of the four corners a quarter turn.",
    "Any corner can be turned, not just the one you played in. Turning moves the computer's marbles too, so it can break its lines or build yours.",
    "Five in a row (across, down or diagonal) wins: 660 plus 14 for every empty hole. Today's two stones turn with their corner and block lines.",
  ],
};
