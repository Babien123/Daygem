import type { GameMeta } from "@/platform/types";

export const ricochetMeta: GameMeta = {
  id: "ricochet",
  title: "Ricochet",
  tagline: "Shatter walls of gem bricks. Chain hits for combos, catch power-ups, clear level after level.",
  category: "arcade",
  durationSec: 120,
  howToPlay: [
    "Move your finger or mouse to slide the paddle (arrow keys work too). Where the ball hits the paddle sets its angle: the edges send it wide.",
    "Break every coloured brick to clear the level. Dark bricks take two hits; grey stone never breaks. Glowing bricks drop power-ups: catch them.",
    "Bricks broken before the ball returns to the paddle build a combo worth up to 8x. Three balls. Today's levels are the same for everyone.",
  ],
};
