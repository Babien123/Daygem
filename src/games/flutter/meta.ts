import type { GameMeta } from "@/platform/types";

export const flutterMeta: GameMeta = {
  id: "flutter",
  title: "Flutter",
  tagline: "Tap to flap a crystal moth through the gaps. One touch and it's over.",
  category: "arcade",
  durationSec: 60,
  howToPlay: [
    "Tap anywhere on the field (or press Space) to flap. Let go and the moth sinks.",
    "Fly through the gaps between the crystal pillars. Touching a pillar or the ground ends the run. The gaps get tighter and some start to drift.",
    "10 points per pillar and 25 for each gem you grab inside a gap. Today's pillars are the same for everyone.",
  ],
};
