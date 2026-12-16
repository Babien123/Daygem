import type { GameMeta } from "@/platform/types";

export const ricochetMeta: GameMeta = {
  id: "ricochet",
  title: "Ricochet",
  tagline: "Keep the ball alive and bank it into the gem. Every gem makes it faster.",
  category: "arcade",
  durationSec: 90,
  howToPlay: [
    "Move your finger or mouse to slide the paddle (arrow keys work too).",
    "Bounce the ball into the gem. Where it hits the paddle sets the angle: the edges send it wide.",
    "Each gem is worth 50, plus 10 more for every gem in a row. Each gem speeds the ball up. Three balls.",
  ],
};
