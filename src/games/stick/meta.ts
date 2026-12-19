import type { GameMeta } from "@/platform/types";

export const stickMeta: GameMeta = {
  id: "stick",
  title: "Stick",
  tagline: "Throw crystal pins into a spinning gem wheel. Never hit another pin.",
  category: "arcade",
  durationSec: 90,
  howToPlay: [
    "Tap (or press Space) to throw a pin up into the spinning wheel. It sticks where it lands.",
    "Hit a pin that is already there and yours bounces off: that costs one of three lives. Stick all of a wheel's pins to shatter it.",
    "10 per pin, 25 for each rim gem you spear, and a bonus for every wheel. Every fifth wheel is a boss with a wild spin. Today's wheels are the same for everyone.",
  ],
};
