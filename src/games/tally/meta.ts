import type { GameMeta } from "@/platform/types";

export const tallyMeta: GameMeta = {
  id: "tally",
  title: "Tally",
  tagline: "A number, then a stream of sums flashing by. Keep the total in your head.",
  category: "numbers",
  durationSec: 90,
  howToPlay: [
    "You see a starting number, then operations one at a time: + 7, − 3, × 2, ÷ 2 and so on. Keep a running total in your head.",
    "When the stream ends, type the total. The running total always stays a whole number from 1 to 99.",
    "150 for the right total, up to 100 for answering fast, and 20 more per extra step. Six chains, each longer and quicker.",
  ],
};
