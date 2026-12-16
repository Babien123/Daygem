import type { GameMeta } from "@/platform/types";

export const deadOnMeta: GameMeta = {
  id: "deadon",
  title: "Dead On",
  tagline: "Stop the clock on exactly 5.00 seconds. The clock vanishes first.",
  category: "estimation",
  durationSec: 60,
  howToPlay: [
    "You get a target time. Tap to start the clock, tap again to stop it on the target.",
    "The clock fades out after a moment, sooner each round. Count in your head.",
    "Within 0.02 s scores 1000. It drops fast from there; over 1.2 s off scores nothing. Five rounds.",
  ],
};
