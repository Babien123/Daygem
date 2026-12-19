import type { GameMeta } from "@/platform/types";

export const retraceMeta: GameMeta = {
  id: "retrace",
  title: "Retrace",
  tagline: "A line snakes across the dots, then vanishes. Draw it back from memory.",
  category: "memory",
  durationSec: 120,
  howToPlay: [
    "Watch a path draw itself from dot to dot, then fade away. Redraw it: drag through the dots, or tap them one by one, starting at the glowing dot.",
    "Every clean path makes the next one longer. The grid grows, and later paths cross over themselves.",
    "A wrong dot costs a life (you have three) and you get a new path of the same length. Longer paths, quick drawing and clean streaks score more.",
  ],
};
