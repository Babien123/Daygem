import type { GameMeta } from "@/platform/types";

export const salvoMeta: GameMeta = {
  id: "salvo",
  title: "Salvo",
  tagline: "Hunt down the computer's hidden fleet before it finds yours.",
  category: "strategy",
  durationSec: 150,
  howToPlay: [
    "Tap a square on the enemy waters to fire. One shot each per turn, and you go first.",
    "Five ships hide there (4, 3, 3, 2 and 2 long). Ships never touch, not even at the corners, so the water around a sunk ship is marked clear.",
    "Sink the whole fleet before the computer sinks yours. A win is 660 plus 25 for every shot you had to spare. Both fleets are the same for everyone today.",
  ],
};
