import type { GameMeta } from "@/platform/types";

export const coilMeta: GameMeta = {
  id: "coil",
  title: "Coil",
  tagline: "Steer a growing ribbon of light into gems. Don't hit the walls or your own tail.",
  category: "arcade",
  durationSec: 90,
  howToPlay: [
    "Swipe anywhere on the board to turn (or use the arrow keys / WASD). You can line up a couple of turns ahead.",
    "Each gem makes you longer and a little faster. Hitting a wall or your own body ends the run.",
    "A gem is 10, plus 5 for every gem in a quick streak. Every fifth gem a golden one shows up for six seconds: 50 or more. Today's gems appear in the same places for everyone.",
  ],
};
