import type { GameMeta } from "@/platform/types";

export const seenItMeta: GameMeta = {
  id: "seenit",
  title: "Seen It",
  tagline: "Cards fly past one by one. Have you seen this exact one before?",
  category: "memory",
  durationSec: 100,
  howToPlay: [
    "One symbol at a time. If you have seen this exact one before in this game, answer Seen it. If not, New. Swipe the card right or left, tap the buttons, or use the arrow keys.",
    "Repeats come back from further and further back, lookalikes share a shape or a colour, and the cards speed up.",
    "100 points per right answer plus a speed bonus, with a combo for streaks and extra for catching long-gap repeats. Three mistakes and it's over.",
  ],
};
