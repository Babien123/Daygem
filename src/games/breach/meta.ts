import type { GameMeta } from "@/platform/types";

export const breachMeta: GameMeta = {
  id: "breach",
  title: "Breach",
  tagline: "Push a pawn through the computer's lines to the far side before it reaches yours.",
  category: "strategy",
  durationSec: 150,
  howToPlay: [
    "Tap one of your pawns, then a glowing square. Pawns step one square forward, straight or diagonally. You go first.",
    "You can only capture diagonally, and only forward. A pawn straight ahead blocks you.",
    "Reach the far row (or take every enemy pawn) to win: 600 plus 30 per pawn you still have and 15 per pawn you took.",
  ],
};
