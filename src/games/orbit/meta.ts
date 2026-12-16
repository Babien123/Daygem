import type { GameMeta } from "@/platform/types";

export const orbitMeta: GameMeta = {
  id: "orbit",
  title: "Orbit",
  tagline: "Circle the core on two lanes. One tap hops you across. Don't hit the red.",
  category: "arcade",
  durationSec: 60,
  howToPlay: [
    "Your light circles the core by itself. Tap anywhere, or press Space, to hop between the inner and outer lane.",
    "Red blocks end the run. Gold sparks are 10 points each, and every full lap is worth 25.",
    "It keeps speeding up. Watch the lap ahead and plan your hops early.",
  ],
};
