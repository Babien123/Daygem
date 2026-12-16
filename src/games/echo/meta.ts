import type { GameMeta } from "@/platform/types";

export const echoMeta: GameMeta = {
  id: "echo",
  title: "Echo",
  tagline: "Nine tiles, one growing sequence. How far can you go?",
  category: "memory",
  durationSec: 90,
  howToPlay: [
    "Tiles light up one after another. When they stop, tap them back in the same order.",
    "Each level replays the whole sequence plus one new tile. One wrong tap ends the run.",
    "Every level you clear is worth 40 × its length, plus a tempo bonus for playing it back briskly. Each tap has 5 seconds.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "Slower playback and one spare life" },
    { id: "normal", label: "Normal", blurb: "The daily game" },
    { id: "hard", label: "Hard", blurb: "Fast playback, 3 seconds per tap" },
  ],
};
