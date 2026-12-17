import type { GameMeta } from "@/platform/types";

export const localTimeMeta: GameMeta = {
  id: "localtime",
  title: "Local Time",
  tagline: "It's 9 in the morning in Stockholm. What time is it in Tokyo?",
  category: "geography",
  durationSec: 100,
  howToPlay: [
    "You see the time in one city. Pick the time it is right now in the other, including whether it's already tomorrow or still yesterday.",
    "Summer time is real: the offsets are the ones in force on the puzzle's date. Some places run on half or quarter hours.",
    "100 per right answer plus up to 150 for speed, with a combo for streaks. Eight rounds, 12 seconds each, harder at the end.",
  ],
};
