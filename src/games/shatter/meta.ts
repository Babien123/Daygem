import type { GameMeta } from "@/platform/types";

export const shatterMeta: GameMeta = {
  id: "shatter",
  title: "Shatter",
  tagline: "Gems fly up. Swipe through them before they fall, and never touch a bomb.",
  category: "arcade",
  durationSec: 90,
  howToPlay: [
    "Gems are tossed up from the bottom. Drag your finger (or mouse) through them to shatter them.",
    "Every gem you let fall costs a life, and so does slicing a bomb. Three lives in all.",
    "10 points per gem, 30 for gold. Cut three or more in one swipe for a combo bonus. Today's tosses are the same for everyone.",
  ],
};
