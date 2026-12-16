import type { GameMeta } from "@/platform/types";

export const headcountMeta: GameMeta = {
  id: "headcount",
  title: "Headcount",
  tagline: "Four crowds, one glance. Which has the most?",
  category: "observation",
  durationSec: 60,
  howToPlay: [
    "Four panels of dots appear for a moment, then hide.",
    "Pick the panel with the most dots. Every right answer scores 100, plus a speed bonus that grows the faster you are.",
    "Answer correctly in a row to build a combo, up to × 1.5. A wrong answer resets it.",
    "Six rounds, each quicker and closer than the last. Too slow? The panels go dark, but you still get one last guess.",
  ],
};
