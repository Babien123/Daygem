import type { GameMeta } from "@/platform/types";

export const patentMeta: GameMeta = {
  id: "patent",
  title: "Patent",
  tagline: "The telephone, the Walkman, the smallpox vaccine. Slide each invention to its year.",
  category: "knowledge",
  durationSec: 150,
  howToPlay: [
    "An invention or discovery appears, with the exact event that dates it. Slide the timeline to the year, nudge it with + and −, and lock in.",
    "Up to 300 for closeness, 100 more for the exact year. Older dates forgive more years: ten years off in 1650 is close, in 1990 it's not.",
    "Close answers in a row build a combo and earn a small speed bonus. Ten inventions, from the 1500s to today, 20 seconds each.",
  ],
};
