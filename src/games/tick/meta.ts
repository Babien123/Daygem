import type { GameMeta } from "@/platform/types";

export const tickMeta: GameMeta = {
  id: "tick",
  title: "Tick",
  tagline: "Start the stopwatch, then stop it on the target time. The clock hides after one second.",
  category: "estimation",
  durationSec: 75,
  howToPlay: [
    "Tap to start. You see the clock for one second, then it hides. Tap again when you think the target time has passed.",
    "250 points within 15 milliseconds, falling to 0 at 1.2 seconds off.",
    "Six targets between 2.5 and 9.5 seconds. Counting in your head is allowed. Good luck staying steady.",
  ],
};
