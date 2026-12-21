import type { GameMeta } from "@/platform/types";

export const lanternMeta: GameMeta = {
  id: "lantern",
  title: "Lantern",
  tagline: "A dark maze, a lantern and not much oil. Follow the flame down the stairs, floor after floor.",
  category: "arcade",
  durationSec: 80,
  howToPlay: [
    "Walk the maze with the arrow keys, swipes or taps. You keep walking along a corridor and round its bends, and stop where it branches.",
    "You only see what the lantern lights, and its flame leans toward the stairs down. The oil burns all the time and the light shrinks with it. Amber flasks in dead ends refill it; each staircase adds a little too.",
    "Each floor is worth 80 points plus 20 per floor deep, each gem 10. Go as deep as you can before the light goes out. Today's floors are the same for everyone.",
  ],
};
