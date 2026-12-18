import type { GameMeta } from "@/platform/types";

export const crumbleMeta: GameMeta = {
  id: "crumble",
  title: "Crumble",
  tagline: "Slide like a queen. The floor you leave falls away. Don't be the one left stranded.",
  category: "strategy",
  durationSec: 120,
  howToPlay: [
    "Tap a glowing tile to slide there: any distance in a straight line or diagonal, but not over a hole or the computer's piece.",
    "The tile you leave crumbles away for good. Then the computer moves and its tile crumbles too.",
    "Whoever has no move on their turn loses. Win for 660 plus 20 for every tile you can still reach.",
  ],
};
