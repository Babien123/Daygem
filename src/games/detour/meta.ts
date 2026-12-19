import type { GameMeta } from "@/platform/types";

export const detourMeta: GameMeta = {
  id: "detour",
  title: "Detour",
  tagline: "Race to the far side, or drop a wall and send the computer the long way round.",
  category: "strategy",
  durationSec: 150,
  howToPlay: [
    "Each turn, either step your pawn one square (up, down, left or right) or place one of your 6 walls. You go first, from the bottom.",
    "A wall is two squares long and blocks steps across it. It can never seal anyone in completely. Pawns that meet can jump over each other.",
    "First to the far row wins: 600 plus 30 for each wall you didn't need and 25 for each step the computer still had to go.",
  ],
};
