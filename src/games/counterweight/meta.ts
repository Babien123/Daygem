import type { GameMeta } from "@/platform/types";

export const counterweightMeta: GameMeta = {
  id: "counterweight",
  title: "Counterweight",
  tagline: "Balanced scales, hidden weights. How many circles tip it level?",
  category: "logic",
  durationSec: 120,
  howToPlay: [
    "Every scale but the last is perfectly balanced. Use them to work out what each shape weighs, measured in circles.",
    "Then pick how many circles balance the last scale. There is always exactly one right answer.",
    "A right answer scores 100, plus a speed bonus that grows the faster you solve it. Right answers in a row build a combo, up to × 1.5.",
    "Five puzzles, from one shape to three that depend on each other.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "One or two shapes, lighter weights, more time" },
    { id: "normal", label: "Normal", blurb: "Up to three shapes, the daily mix" },
    { id: "hard", label: "Hard", blurb: "Three shapes, heavier weights, no free clues" },
  ],
};
